import type { PrismaClient } from '@scorns/db';

/** Today's numbers, added and counted by the database so no order list is loaded. */
export function createDashboardRepository(prisma: PrismaClient) {
  return {
    async defaultBranchId() {
      return (await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } }))?.id ?? null;
    },

    async today(branchId: string, start: Date, end: Date) {
      const today = { gte: start, lt: end };
      const [money, open, done, ovens, baking, delivering, waitingShipper] = await Promise.all([
        prisma.payment.aggregate({
          _sum: { amountVnd: true },
          where: { createdAt: today, order: { branchId } },
        }),
        prisma.order.groupBy({
          by: ['status'],
          _count: { _all: true },
          where: { branchId, status: { in: ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] } },
        }),
        prisma.order.count({
          where: {
            branchId,
            status: { in: ['PICKED_UP', 'DELIVERED', 'NO_SHOW', 'CANCELLED'] },
            updatedAt: today,
          },
        }),
        prisma.bakeBatch.findMany({
          where: { branchId, status: { in: ['PLANNED', 'BAKING'] }, scheduledOutAt: today },
          include: { product: { select: { name: true } } },
          orderBy: { scheduledOutAt: 'asc' },
          take: 5,
        }),
        prisma.bakeBatch.count({ where: { branchId, status: 'BAKING', scheduledOutAt: today } }),
        // A cancelled order can keep its delivery row, so only orders still open are counted.
        prisma.delivery.count({
          where: {
            status: { in: ['ASSIGNED', 'ON_THE_WAY'] },
            order: { branchId, status: { in: ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] } },
          },
        }),
        prisma.delivery.count({
          where: {
            status: 'PENDING',
            order: { branchId, status: { in: ['PAID', 'PREPARING', 'READY'] } },
          },
        }),
      ]);
      return { money, open, done, ovens, baking, delivering, waitingShipper };
    },
  };
}

export type DashboardRepository = ReturnType<typeof createDashboardRepository>;
