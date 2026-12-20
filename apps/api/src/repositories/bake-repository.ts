import type { PrismaClient } from '@scorns/db';
import type { BatchStatus } from '@scorns/domain/bake-batch';

const include = {
  product: { select: { slug: true, name: true, bakeMinutes: true } },
} as const;

type NewBatch = {
  branchId: string;
  productId: string;
  quantity: number;
  scheduledOutAt: Date;
  earlyReserveFrom: Date;
  publicReserveFrom: Date;
};

type Edit = {
  quantity?: number;
  scheduledOutAt?: Date;
  earlyReserveFrom?: Date;
  publicReserveFrom?: Date;
};

/**
 * Database access for bake batches. Stock numbers are only ever changed by conditional UPDATEs that
 * name the state they expect, so two people pressing at once cannot both win (ADR-0005).
 */
export function createBakeRepository(prisma: PrismaClient) {
  return {
    /** Single-store for now: staff without a branch work in the oldest one. */
    async defaultBranchId(): Promise<string | null> {
      const branch = await prisma.branch.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      return branch?.id ?? null;
    },

    /** The product a batch is for: null when it is missing or off sale. */
    product: (id: string) =>
      prisma.product.findFirst({
        where: { id, isActive: true },
        select: { reservable: true, bakeMinutes: true },
      }),

    between: (branchId: string, from: Date, to: Date) =>
      prisma.bakeBatch.findMany({
        where: { branchId, scheduledOutAt: { gte: from, lt: to } },
        include,
        orderBy: { scheduledOutAt: 'asc' },
      }),

    /** Today's batches for the public board, with what a card shows about the product. */
    board: (branchId: string, from: Date, to: Date) =>
      prisma.bakeBatch.findMany({
        where: { branchId, status: { not: 'CANCELLED' }, scheduledOutAt: { gte: from, lt: to } },
        include: {
          product: {
            select: {
              slug: true,
              name: true,
              priceVnd: true,
              images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
            },
          },
        },
        orderBy: { scheduledOutAt: 'asc' },
      }),

    stock: (ids: string[]) =>
      prisma.bakeBatch.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          branchId: true,
          quantity: true,
          reservedQty: true,
          soldQty: true,
          status: true,
        },
      }),

    async batchesOfOrder(orderId: string): Promise<string[]> {
      const items = await prisma.orderItem.findMany({
        where: { orderId },
        select: { bakeBatchId: true },
      });
      return items.map((item) => item.bakeBatchId);
    },

    batch: (id: string) => prisma.bakeBatch.findUnique({ where: { id }, include }),

    create: (data: NewBatch) => prisma.bakeBatch.create({ data, include }),

    /** Customers see batches that are coming or on the shelf, today only. */
    async onSaleForProduct(productId: string, from: Date, to: Date) {
      return prisma.bakeBatch.findMany({
        where: {
          productId,
          status: { in: ['PLANNED', 'BAKING', 'OUT'] },
          scheduledOutAt: { gte: from, lt: to },
        },
        orderBy: { scheduledOutAt: 'asc' },
      });
    },

    /**
     * Edits an unfinished batch. The quantity change is one UPDATE that refuses to go below what is
     * already held or sold. Returns null when nothing was changed, so the caller can say why.
     */
    async edit(
      id: string,
      { quantity, scheduledOutAt, earlyReserveFrom, publicReserveFrom }: Edit,
    ) {
      return prisma.$transaction(async (tx) => {
        if (quantity !== undefined) {
          const changed = await tx.$executeRaw`
            UPDATE bake_batch SET quantity = ${quantity}, updated_at = now()
            WHERE id = ${id} AND status IN ('PLANNED', 'BAKING') AND reserved_qty + sold_qty <= ${quantity}`;
          if (changed === 0) return null;
        }
        if (scheduledOutAt && earlyReserveFrom && publicReserveFrom) {
          const moved = await tx.bakeBatch.updateMany({
            where: { id, status: { in: ['PLANNED', 'BAKING'] } },
            data: { scheduledOutAt, earlyReserveFrom, publicReserveFrom },
          });
          if (moved.count === 0) return null;
        }
        return tx.bakeBatch.findUnique({ where: { id }, include });
      });
    },

    /** Moves a batch from the status the caller saw to the next one; false if it changed meanwhile. */
    async changeStatus(id: string, from: BatchStatus, to: BatchStatus, outAt?: Date) {
      const result = await prisma.bakeBatch.updateMany({
        where: { id, status: from },
        data: { status: to, ...(outAt ? { outAt } : {}) },
      });
      return result.count === 1;
    },
  };
}

export type BakeRepository = ReturnType<typeof createBakeRepository>;
