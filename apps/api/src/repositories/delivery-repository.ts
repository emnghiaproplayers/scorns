import type { PrismaClient } from '@scorns/db';

/** Where the shop is and the rings it delivers to. Read-only for now; the admin edits them in 3.6c. */
export function createDeliveryRepository(prisma: PrismaClient) {
  return {
    async shopAndZones() {
      const branch = await prisma.branch.findFirst({
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          lat: true,
          lng: true,
          zones: { orderBy: { fromKm: 'asc' }, select: { fromKm: true, toKm: true, feeVnd: true } },
        },
      });
      return branch;
    },
  };
}

export type DeliveryRepository = ReturnType<typeof createDeliveryRepository>;
