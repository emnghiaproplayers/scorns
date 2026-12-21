import type { PrismaClient } from '@scorns/db';
import { transitionOrder } from '@scorns/domain/order';
import { AppError } from '../utils/errors';
import { settleNoShow } from './no-show';

const include = {
  items: {
    include: {
      batch: { select: { scheduledOutAt: true } },
      product: { select: { slug: true } },
    },
    orderBy: { id: 'asc' },
  },
  voucher: { select: { code: true, valueVnd: true, expiresAt: true } },
} as const;

export type NewOrder = {
  code: string;
  userId: string;
  /** Portions wanted per batch; one entry per batch. */
  lines: { bakeBatchId: string; quantity: number }[];
  /** Members with early access may hold a little sooner. */
  earlyAccess: boolean;
  now: Date;
  holdExpiresAt: Date;
  /** Works out money from the prices read inside the transaction. */
  totals: (lines: { unitPriceVnd: number; quantity: number }[]) => {
    subtotalVnd: number;
    shippingVnd: number;
    discountVnd: number;
    totalVnd: number;
  };
};

const HOLDABLE = ['PLANNED', 'BAKING', 'OUT'];

/**
 * Database access for orders. Portions are held by one conditional UPDATE per batch that also checks
 * there is enough left, so two customers can never hold the same last portion (ADR-0005). All the
 * lines and the order itself are saved in one transaction: if one batch is sold out, nothing is held.
 */
export function createOrderRepository(prisma: PrismaClient) {
  return {
    async create(input: NewOrder) {
      return prisma.$transaction(
        async (tx) => {
          const ids = input.lines.map((line) => line.bakeBatchId);
          const batches = await tx.bakeBatch.findMany({
            where: { id: { in: ids } },
            include: { product: { select: { id: true, name: true, priceVnd: true } } },
          });
          const priced: {
            batchId: string;
            productId: string;
            name: unknown;
            unitPriceVnd: number;
            quantity: number;
          }[] = [];

          for (const line of input.lines) {
            const batch = batches.find((row) => row.id === line.bakeBatchId);
            if (!batch) throw new AppError('NOT_FOUND', 404, 'Batch not found');
            if (!HOLDABLE.includes(batch.status) && batch.status !== 'SOLD_OUT') {
              throw new AppError('BATCH_CLOSED', 409, 'This batch is no longer on sale');
            }

            // The only write to the stock: it succeeds only if the portions are really free.
            const held = await tx.$executeRaw`
            UPDATE bake_batch SET reserved_qty = reserved_qty + ${line.quantity}, updated_at = now()
            WHERE id = ${line.bakeBatchId}
              AND status IN ('PLANNED', 'BAKING', 'OUT')
              AND (CASE WHEN ${input.earlyAccess} THEN early_reserve_from ELSE public_reserve_from END) <= ${input.now}
              AND quantity - reserved_qty - sold_qty >= ${line.quantity}`;
            if (held === 0) {
              // Nothing was changed: say why, so the customer knows what to do.
              const opensAt = input.earlyAccess ? batch.earlyReserveFrom : batch.publicReserveFrom;
              if (batch.status !== 'SOLD_OUT' && opensAt > input.now) {
                throw new AppError('RESERVE_NOT_OPEN', 409, 'Holding opens later for this batch');
              }
              throw new AppError('SOLD_OUT', 409, 'Not enough portions left');
            }
            priced.push({
              batchId: batch.id,
              productId: batch.product.id,
              name: batch.product.name,
              unitPriceVnd: batch.product.priceVnd,
              quantity: line.quantity,
            });
          }

          const totals = input.totals(priced);
          const order = await tx.order.create({
            data: {
              code: input.code,
              branchId: batches[0]?.branchId ?? '',
              userId: input.userId,
              channel: 'WEB',
              holdExpiresAt: input.holdExpiresAt,
              ...totals,
              items: {
                create: priced.map((item) => ({
                  productId: item.productId,
                  bakeBatchId: item.batchId,
                  quantity: item.quantity,
                  unitPriceVnd: item.unitPriceVnd,
                  productName: item.name as object,
                })),
              },
              history: {
                create: { fromStatus: null, toStatus: 'PENDING_PAYMENT', actorId: input.userId },
              },
            },
            include,
          });
          return order;
        },
        // A rush of customers queues for a database connection; give them time instead of failing.
        { maxWait: 15_000, timeout: 20_000 },
      );
    },

    /**
     * Lets go of the portions of every unpaid order whose hold ran out. Safe to run twice or from two
     * places at once: an order only moves once (conditional update), and only that move gives the
     * portions back. Returns the ids of the orders that expired just now.
     */
    async expireDue(now: Date, limit = 100): Promise<string[]> {
      const due = await prisma.order.findMany({
        where: { status: 'PENDING_PAYMENT', holdExpiresAt: { lte: now } },
        select: { id: true },
        orderBy: { holdExpiresAt: 'asc' },
        take: limit,
      });
      const expired: string[] = [];
      for (const { id } of due) {
        const done = await prisma.$transaction(async (tx) => {
          const moved = await tx.order.updateMany({
            where: { id, status: 'PENDING_PAYMENT', holdExpiresAt: { lte: now } },
            data: { status: 'EXPIRED' },
          });
          if (moved.count === 0) return false; // Paid or expired by someone else a moment ago.
          const items = await tx.orderItem.findMany({
            where: { orderId: id },
            select: { bakeBatchId: true, quantity: true },
          });
          for (const item of items) {
            await tx.$executeRaw`
              UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, updated_at = now()
              WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
          }
          await tx.orderStatusHistory.create({
            data: { orderId: id, ...transitionOrder('PENDING_PAYMENT', 'EXPIRED') },
          });
          return true;
        });
        if (done) expired.push(id);
      }
      return expired;
    },

    /**
     * Ready orders nobody collected before their pickup deadline become NO_SHOW: the portions go back
     * to the batch and the customer gets a voucher. Each order moves once (conditional update), so
     * two sweeps at the same time never pay out twice. Returns the ids moved just now.
     */
    async markNoShows(now: Date, limit = 100): Promise<string[]> {
      const due = await prisma.order.findMany({
        where: { status: 'READY', pickupDeadline: { lte: now } },
        select: { id: true },
        orderBy: { pickupDeadline: 'asc' },
        take: limit,
      });
      const moved: string[] = [];
      for (const { id } of due) {
        const done = await prisma.$transaction(async (tx) => {
          const changed = await tx.order.updateMany({
            where: { id, status: 'READY', pickupDeadline: { lte: now } },
            data: { status: 'NO_SHOW' },
          });
          if (changed.count === 0) return false; // Collected or handled by someone else a moment ago.
          const order = await tx.order.findUniqueOrThrow({
            where: { id },
            select: {
              id: true,
              userId: true,
              totalVnd: true,
              items: { select: { bakeBatchId: true, quantity: true } },
            },
          });
          await settleNoShow(tx, order, order.items, now);
          await tx.orderStatusHistory.create({
            data: { orderId: id, ...transitionOrder('READY', 'NO_SHOW') },
          });
          return true;
        });
        if (done) moved.push(id);
      }
      return moved;
    },

    forUser: (userId: string, id: string) =>
      prisma.order.findFirst({ where: { id, userId }, include }),

    listForUser: (userId: string) =>
      prisma.order.findMany({
        where: { userId },
        include,
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
