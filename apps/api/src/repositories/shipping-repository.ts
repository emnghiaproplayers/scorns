import type { PrismaClient } from '@scorns/db';
import { ASSIGNABLE_DELIVERY, ASSIGNABLE_ORDER, type DeliveryZone } from '@scorns/domain/delivery';
import { type OrderStatus, stockEffectOf, transitionOrder } from '@scorns/domain/order';

const include = {
  order: {
    select: {
      code: true,
      status: true,
      totalVnd: true,
      requestedAt: true,
      items: {
        select: {
          productName: true,
          quantity: true,
          batch: { select: { scheduledOutAt: true } },
        },
        orderBy: { id: 'asc' },
      },
    },
  },
  shipper: { select: { id: true, name: true } },
} as const;

/** Paid orders that are not finished yet. */
const OPEN: OrderStatus[] = ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

const openOrToday = (dayStart: Date, dayEnd: Date) => [
  { order: { status: { in: OPEN } } },
  { status: 'DELIVERED' as const, deliveredAt: { gte: dayStart, lt: dayEnd } },
];

export type Move = {
  order: { from: OrderStatus; to: OrderStatus };
  delivery: { from: 'ASSIGNED' | 'ON_THE_WAY'; to: 'ON_THE_WAY' | 'DELIVERED' };
};

class Lost extends Error {}

/** Database access for deliveries. Every step is a conditional update, so two people cannot both win. */
export function createShippingRepository(prisma: PrismaClient) {
  return {
    async defaultBranchId() {
      const branch = await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } });
      return branch?.id ?? null;
    },

    board: (branchId: string, dayStart: Date, dayEnd: Date) =>
      prisma.delivery.findMany({
        where: { order: { branchId }, OR: openOrToday(dayStart, dayEnd) },
        include,
        orderBy: { createdAt: 'asc' },
        take: 200,
      }),

    mine: (shipperId: string, dayStart: Date, dayEnd: Date) =>
      prisma.delivery.findMany({
        where: { shipperId, OR: openOrToday(dayStart, dayEnd) },
        include,
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),

    byCode: (code: string) => prisma.delivery.findFirst({ where: { order: { code } }, include }),

    shippers: (branchId: string) =>
      prisma.user.findMany({
        where: { role: 'SHIPPER', branchId, NOT: { banned: true } },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),

    zones: (branchId: string) =>
      prisma.deliveryZone.findMany({
        where: { branchId },
        select: { fromKm: true, toKm: true, feeVnd: true },
        orderBy: { fromKm: 'asc' },
      }),

    /** New rings and the audit line are saved together. */
    async replaceZones(branchId: string, zones: DeliveryZone[], actorId: string) {
      await prisma.$transaction(async (tx) => {
        const before = await tx.deliveryZone.findMany({
          where: { branchId },
          select: { fromKm: true, toKm: true, feeVnd: true },
          orderBy: { fromKm: 'asc' },
        });
        await tx.deliveryZone.deleteMany({ where: { branchId } });
        await tx.deliveryZone.createMany({ data: zones.map((zone) => ({ ...zone, branchId })) });
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'DELIVERY_ZONES_CHANGED',
            entity: 'branch',
            entityId: branchId,
            before: { zones: before },
            after: { zones },
          },
        });
      });
    },

    /** False when the food already left, the order ended, or there is no such delivery. */
    async assign(code: string, shipperId: string, now: Date) {
      const done = await prisma.delivery.updateMany({
        where: {
          status: { in: [...ASSIGNABLE_DELIVERY] },
          order: { code, status: { in: [...ASSIGNABLE_ORDER] } },
        },
        data: { shipperId, status: 'ASSIGNED', assignedAt: now },
      });
      return done.count === 1;
    },

    /**
     * Moves the order and its delivery one step together, for the assigned shipper only. Food that
     * leaves the shop turns held portions into sold ones. Returns the order id, or null when the
     * order or delivery was not where this step starts.
     */
    async move(
      code: string,
      shipperId: string,
      step: Move,
      note: string | null,
      now: Date,
    ): Promise<string | null> {
      const history = transitionOrder(step.order.from, step.order.to);
      try {
        return await prisma.$transaction(
          async (tx) => {
            const order = await tx.order.updateMany({
              where: { code, status: step.order.from },
              data: { status: step.order.to },
            });
            if (order.count === 0) throw new Lost();
            const delivery = await tx.delivery.updateMany({
              where: { order: { code }, shipperId, status: step.delivery.from },
              data: {
                status: step.delivery.to,
                ...(step.delivery.to === 'ON_THE_WAY'
                  ? { pickedUpAt: now }
                  : { deliveredAt: now, deliveredNote: note }),
              },
            });
            if (delivery.count === 0) throw new Lost(); // Rolls the order back too.
            const saved = await tx.order.findUniqueOrThrow({
              where: { code },
              select: { id: true, items: { select: { bakeBatchId: true, quantity: true } } },
            });
            if (stockEffectOf(step.order.to) === 'SELL') {
              for (const item of saved.items) {
                await tx.$executeRaw`
                  UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, sold_qty = sold_qty + ${item.quantity}, updated_at = now()
                  WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
              }
            }
            await tx.orderStatusHistory.create({
              data: { orderId: saved.id, ...history, actorId: shipperId },
            });
            return saved.id;
          },
          { maxWait: 15_000, timeout: 20_000 },
        );
      } catch (error) {
        if (error instanceof Lost) return null;
        throw error;
      }
    },
  };
}

export type ShippingRepository = ReturnType<typeof createShippingRepository>;
