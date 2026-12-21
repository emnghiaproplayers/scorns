import { type Clock, now } from '@scorns/domain/clock';
import {
  HOLD_MINUTES,
  MAX_ORDER_LINES,
  MAX_PER_BATCH,
  newOrderCode,
  orderTotals,
} from '@scorns/domain/order';
import type { ApiSources } from '@scorns/shared/api';
import { localizedTextSchema } from '@scorns/shared/catalog';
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
};

const noExtras: OrderExtras = { payment: () => null, watchToken: () => null };

function toOrder({ items, ...row }: Row, extras: OrderExtras) {
  return orderSchema.parse({
    id: row.id,
    code: row.code,
    status: row.status,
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

/**
 * Ready orders nobody collected in time become no-shows: the portions go back and the customer gets a
 * voucher. Then whoever is watching is told.
 */
export function createNoShowSweep(
  repository: Pick<OrderRepository, 'markNoShows'>,
  clock: Clock = now,
  onNoShow: (orderId: string) => void = () => {},
) {
  return async (): Promise<number> => {
    const ids = await repository.markNoShows(clock());
    for (const id of ids) onNoShow(id);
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
      const holdExpiresAt = new Date(at.getTime() + HOLD_MINUTES * 60 * 1000);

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
            totals: (priced) => orderTotals(priced),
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

    async get(actor, id) {
      await sweep();
      const row = await repository.forUser(actor.id, id);
      return row ? toOrder(row, extras) : null;
    },

    async list(actor) {
      await sweep();
      return (await repository.listForUser(actor.id)).map((row) => toOrder(row, extras));
    },
  };
}
