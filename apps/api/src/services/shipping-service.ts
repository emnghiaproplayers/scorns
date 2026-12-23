import { type Clock, now } from '@scorns/domain/clock';
import { buildZones, SHIPPER_ACTIONS } from '@scorns/domain/delivery';
import type { OrderStatus } from '@scorns/domain/order';
import { vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import type { Me } from '@scorns/shared/auth';
import { localizedTextSchema } from '@scorns/shared/catalog';
import {
  deliveryBoardSchema,
  deliveryJobSchema,
  myDeliveriesSchema,
} from '@scorns/shared/shipping';
import type { ShippingRepository } from '../repositories/shipping-repository';
import { AppError } from '../utils/errors';

type Row = NonNullable<Awaited<ReturnType<ShippingRepository['byCode']>>>;

function toJob({ order, ...row }: Row) {
  return deliveryJobSchema.parse({
    code: order.code,
    orderStatus: order.status,
    status: row.status,
    addressText: row.addressText,
    lat: row.lat,
    lng: row.lng,
    distanceKm: row.distanceKm,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    note: row.note,
    deliveredNote: row.deliveredNote,
    items: order.items.map((item) => ({
      productName: localizedTextSchema.parse(item.productName),
      quantity: item.quantity,
    })),
    totalVnd: order.totalVnd,
    readyAt: new Date(
      Math.max(...order.items.map((item) => item.batch.scheduledOutAt.getTime())),
    ).toISOString(),
    requestedAt: order.requestedAt?.toISOString() ?? null,
    shipper: row.shipper,
  });
}

export type ShippingExtras = {
  watchToken: () => string | null;
  /** Called after the database committed. */
  notify: (orderId: string, status: OrderStatus) => void;
};

const noExtras: ShippingExtras = { watchToken: () => null, notify: () => {} };

/** Deliveries: the counter hands them to a shipper, the shipper carries them, the admin sets prices. */
export function createShippingService(
  repository: ShippingRepository,
  clock: Clock = now,
  extras: ShippingExtras = noExtras,
): NonNullable<ApiSources['shipping']> {
  const branchOf = async (actor: Me) => {
    const branchId = actor.branchId ?? (await repository.defaultBranchId());
    if (!branchId) throw new AppError('NOT_FOUND', 404, 'No store is set up');
    return branchId;
  };
  const job = async (code: string) => {
    const row = await repository.byCode(code);
    if (!row) throw new AppError('NOT_FOUND', 404, 'Delivery not found');
    return row;
  };
  /** Only your own deliveries exist for you: someone else's looks like an unknown code. */
  const own = async (actor: Me, code: string) => {
    const row = await job(code);
    if (row.shipper?.id !== actor.id) {
      throw new AppError('NOT_FOUND', 404, 'Delivery not found');
    }
    return row;
  };

  return {
    async board(actor) {
      const branchId = await branchOf(actor);
      const { start, end } = vnDayRange(clock());
      const [rows, shippers, zones] = await Promise.all([
        repository.board(branchId, start, end),
        repository.shippers(branchId),
        repository.zones(branchId),
      ]);
      return deliveryBoardSchema.parse({
        items: rows.map(toJob),
        shippers,
        zones,
        watchToken: extras.watchToken(),
      });
    },

    async assign(actor, rawCode, shipperId) {
      const code = rawCode.toUpperCase();
      const shippers = await repository.shippers(await branchOf(actor));
      if (!shippers.some((shipper) => shipper.id === shipperId)) {
        throw new AppError('NOT_FOUND', 404, 'Shipper not found');
      }
      await job(code);
      if (!(await repository.assign(code, shipperId, clock()))) {
        throw new AppError('INVALID_TRANSITION', 409, 'This delivery can no longer be assigned');
      }
      const saved = await job(code);
      extras.notify(saved.orderId, saved.order.status as OrderStatus);
      return toJob(saved);
    },

    async setZones(actor, input) {
      const zones = buildZones(input.zones);
      if (!zones) {
        throw new AppError('INVALID_INPUT', 400, 'Each ring must reach further than the last');
      }
      const branchId = await branchOf(actor);
      await repository.replaceZones(branchId, zones, actor.id);
      return { zones };
    },

    async mine(actor) {
      const { start, end } = vnDayRange(clock());
      const rows = await repository.mine(actor.id, start, end);
      return myDeliveriesSchema.parse({
        items: rows.map(toJob),
        watchToken: extras.watchToken(),
      });
    },

    async get(actor, code) {
      return toJob(await own(actor, code.toUpperCase()));
    },

    async act(actor, rawCode, { action, note }) {
      const code = rawCode.toUpperCase();
      await own(actor, code);
      const orderId = await repository.move(
        code,
        actor.id,
        SHIPPER_ACTIONS[action],
        note || null,
        clock(),
      );
      if (!orderId) {
        throw new AppError('INVALID_TRANSITION', 409, `Cannot ${action} this delivery now`);
      }
      extras.notify(orderId, SHIPPER_ACTIONS[action].order.to);
      return toJob(await job(code));
    },
  };
}
