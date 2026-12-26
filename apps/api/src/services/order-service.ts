import { type Clock, now } from '@scorns/domain/clock';
import {
  HOLD_MINUTES,
  MAX_ORDER_LINES,
  MAX_PER_BATCH,
  newOrderCode,
  orderTotals,
} from '@scorns/domain/order';
import { normalizeVnPhone } from '@scorns/domain/phone';
import { isRequestedTimeAllowed } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { localizedTextSchema } from '@scorns/shared/catalog';
import type { DeliveryAddress, DeliveryQuote, GeoPoint } from '@scorns/shared/delivery';
import { orderSchema } from '@scorns/shared/orders';
import type { OrderRepository } from '../repositories/order-repository';
import { AppError } from '../utils/errors';

type Row = NonNullable<Awaited<ReturnType<OrderRepository['forUser']>>>;

/** What depends on the deployment: how to pay, and who may listen to an order. */
export type OrderExtras = {
  payment: (order: { code: string; totalVnd: number }) => unknown;
  watchToken: (orderId: string) => string | null;
  /** Called after the database committed, once per order whose hold just ran out. */
  onExpired?: (orderId: string) => void;
  /** Called after a new order held its portions. */
  onCreated?: (orderId: string) => void;
  /** Prices delivery to a point; absent when delivery is not available. */
  quoteDelivery?: (point: GeoPoint) => Promise<DeliveryQuote>;
  /** How long portions are held for payment; the admin can change it. */
  holdMinutes?: () => Promise<number>;
};

const noExtras: OrderExtras = { payment: () => null, watchToken: () => null };

/** The fee and distance are worked out here; the browser only says where. */
async function priceDelivery(address: DeliveryAddress, extras: OrderExtras) {
  if (!extras.quoteDelivery) {
    throw new AppError('DELIVERY_OFF', 503, 'Delivery is not set up yet');
  }
  const contactPhone = normalizeVnPhone(address.contactPhone);
  if (!contactPhone) {
    throw new AppError('INVALID_PHONE', 400, 'That is not a Vietnamese mobile number');
  }
  const quote = await extras.quoteDelivery({ lat: address.lat, lng: address.lng });
  if (quote.feeVnd === null) {
    throw new AppError('OUT_OF_RANGE', 409, 'We do not deliver that far');
  }
  return {
    feeVnd: quote.feeVnd,
    record: {
      addressText: `${address.street}, ${address.ward}, Đà Nẵng`,
      lat: address.lat,
      lng: address.lng,
      distanceKm: quote.distanceKm,
      contactName: address.contactName,
      contactPhone,
      note: address.note || null,
    },
  };
}

function toOrder({ items, ...row }: Row, extras: OrderExtras) {
  return orderSchema.parse({
    id: row.id,
    code: row.code,
    status: row.status,
    fulfillment: row.fulfillment,
    requestedAt: row.requestedAt?.toISOString() ?? null,
    delivery: row.delivery,
    items: items.map((item) => ({
      bakeBatchId: item.bakeBatchId,
      productSlug: item.product.slug,
      productName: localizedTextSchema.parse(item.productName),
      quantity: item.quantity,
      unitPriceVnd: item.unitPriceVnd,
      scheduledOutAt: item.batch.scheduledOutAt.toISOString(),
    })),
    subtotalVnd: row.subtotalVnd,
    shippingVnd: row.shippingVnd,
    discountVnd: row.discountVnd,
    totalVnd: row.totalVnd,
    holdExpiresAt: row.holdExpiresAt?.toISOString() ?? null,
    voucher: row.voucher
      ? {
          code: row.voucher.code,
          valueVnd: row.voucher.valueVnd,
          expiresAt: row.voucher.expiresAt.toISOString(),
        }
      : null,
    createdAt: row.createdAt.toISOString(),
    payment: row.status === 'PENDING_PAYMENT' ? extras.payment(row) : null,
    watchToken: extras.watchToken(row.id),
  });
}

const isCodeClash = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002';

/** Gives back the portions of every unpaid order past its hold, then tells whoever is watching. */
export function createHoldSweep(
  repository: Pick<OrderRepository, 'expireDue'>,
  clock: Clock = now,
  onExpired: (orderId: string) => void = () => {},
) {
  return async (): Promise<number> => {
    const ids = await repository.expireDue(clock());
    for (const id of ids) onExpired(id);
    return ids.length;
  };
}

export function createOrderService(
  repository: OrderRepository,
  clock: Clock = now,
  randomCode: () => string = newOrderCode,
  extras: OrderExtras = noExtras,
): ApiSources['orders'] {
  const sweep = createHoldSweep(repository, clock, extras.onExpired);
  return {
    async create(actor, input) {
      // Lazy expiry: portions of abandoned orders come back before we look at the stock.
      await sweep();
      // One line per batch: asking for the same batch twice adds up.
      const merged = new Map<string, number>();
      for (const item of input.items) {
        merged.set(item.bakeBatchId, (merged.get(item.bakeBatchId) ?? 0) + item.quantity);
      }
      if (merged.size > MAX_ORDER_LINES || [...merged.values()].some((n) => n > MAX_PER_BATCH)) {
        throw new AppError(
          'LIMIT_EXCEEDED',
          400,
          `At most ${MAX_PER_BATCH} portions of a batch in one order`,
        );
      }
      const lines = [...merged].map(([bakeBatchId, quantity]) => ({ bakeBatchId, quantity }));
      const at = clock();
      const holdMinutes = (await extras.holdMinutes?.()) ?? HOLD_MINUTES;
      const holdExpiresAt = new Date(at.getTime() + holdMinutes * 60 * 1000);

      const delivery = input.delivery ? await priceDelivery(input.delivery, extras) : null;
      const requestedAt = input.requestedAt ? new Date(input.requestedAt) : null;
      const checkRequestedAt = (lastOut: Date) => {
        if (requestedAt && !isRequestedTimeAllowed(requestedAt, lastOut, at)) {
          throw new AppError('BAD_TIME', 400, 'That time does not fit these batches');
        }
      };

      // A clash on the random code is rare; try another one a few times.
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const order = await repository.create({
            code: randomCode(),
            userId: actor.id,
            lines,
            earlyAccess: false, // Gold members and early passes arrive with the loyalty steps.
            now: at,
            holdExpiresAt,
            requestedAt,
            checkRequestedAt,
            delivery: delivery?.record ?? null,
            voucherCode: input.voucherCode ?? null,
            totals: (priced, voucherVnd) => orderTotals(priced, delivery?.feeVnd ?? 0, voucherVnd),
          });
          extras.onCreated?.(order.id);
          return toOrder(order, extras);
        } catch (error) {
          if ((error as { code?: string }).code === 'P2028') {
            throw new AppError('BUSY', 503, 'Too many people at once, please try again');
          }
          if (!isCodeClash(error)) throw error;
        }
      }
      throw new AppError('INTERNAL', 500, 'Could not create an order code');
    },

    async vouchers(actor) {
      // A voucher held by an abandoned order is free again once that order expires.
      await sweep();
      return (await repository.vouchers(actor.id, clock())).map((voucher) => ({
        code: voucher.code,
        valueVnd: voucher.valueVnd,
        expiresAt: voucher.expiresAt.toISOString(),
      }));
    },

    async get(actor, id) {
      await sweep();
      const row = await repository.forUser(actor.id, id);
      return row ? toOrder(row, extras) : null;
    },

    async list(actor, { page, pageSize = 10, code }) {
      await sweep();
      const { rows, total } = await repository.listForUser(actor.id, {
        ...(code ? { code: code.toUpperCase() } : {}),
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
      return { items: rows.map((row) => toOrder(row, extras)), total };
    },
  };
}
