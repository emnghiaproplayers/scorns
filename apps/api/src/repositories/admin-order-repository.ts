import type { PrismaClient } from '@scorns/db';
import { type OrderStatus, stockEffectOf, transitionOrder } from '@scorns/domain/order';
import { releaseAndRefund } from './voucher-ledger';

const include = {
  items: {
    include: {
      batch: { select: { scheduledOutAt: true } },
      product: { select: { slug: true } },
    },
    orderBy: { id: 'asc' },
  },
  user: { select: { name: true } },
  delivery: {
    select: {
      addressText: true,
      contactName: true,
      contactPhone: true,
      note: true,
      distanceKm: true,
    },
  },
  history: { orderBy: { createdAt: 'asc' } },
} as const;

/** Orders the kitchen and the counter still have to deal with. */
const ACTIVE: OrderStatus[] = ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];
/** Finished today: shown in the last column until the day ends. */
const FINISHED: OrderStatus[] = ['PICKED_UP', 'DELIVERED', 'NO_SHOW', 'CANCELLED'];

/** Database access for the counter board. Status changes are conditional, so two people can not both win. */
export function createAdminOrderRepository(prisma: PrismaClient) {
  return {
    async defaultBranchId() {
      const branch = await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } });
      return branch?.id ?? null;
    },

    /**
     * Every open order, oldest first (first come, first served), then today's finished ones, newest
     * first. No cap: a busy day must never hide an order that still needs work.
     */
    async list(branchId: string, dayStart: Date, dayEnd: Date) {
      const [open, finished] = await Promise.all([
        prisma.order.findMany({
          where: { branchId, status: { in: ACTIVE } },
          include,
          orderBy: { createdAt: 'asc' },
        }),
        prisma.order.findMany({
          where: {
            branchId,
            status: { in: FINISHED },
            updatedAt: { gte: dayStart, lt: dayEnd },
          },
          include,
          orderBy: { updatedAt: 'desc' },
        }),
      ]);
      return [...open, ...finished];
    },

    byCode: (code: string) => prisma.order.findUnique({ where: { code }, include }),

    /**
     * Moves an order one step, if it is still in the status the caller saw. Handing it over turns the
     * held portions into sold ones; a no-show or a cancellation gives them back with a voucher. Returns false when someone else moved it.
     */
    async change(code: string, from: OrderStatus, to: OrderStatus, actorId: string) {
      const history = transitionOrder(from, to);
      return prisma.$transaction(
        async (tx) => {
          const moved = await tx.order.updateMany({
            where: { code, status: from },
            data: { status: to },
          });
          if (moved.count === 0) return false;
          const order = await tx.order.findUniqueOrThrow({
            where: { code },
            select: {
              id: true,
              userId: true,
              totalVnd: true,
              discountVnd: true,
              items: { select: { bakeBatchId: true, quantity: true } },
            },
          });
          if (stockEffectOf(to) === 'RELEASE') {
            // Portions go back and the customer is paid back in a voucher.
            await releaseAndRefund(tx, order, order.items, new Date());
          } else if (stockEffectOf(to) === 'SELL') {
            for (const item of order.items) {
              await tx.$executeRaw`
                UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, sold_qty = sold_qty + ${item.quantity}, updated_at = now()
                WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
            }
          }
          await tx.orderStatusHistory.create({ data: { orderId: order.id, ...history, actorId } });
          return true;
        },
        { maxWait: 15_000, timeout: 20_000 },
      );
    },
  };
}

export type AdminOrderRepository = ReturnType<typeof createAdminOrderRepository>;
