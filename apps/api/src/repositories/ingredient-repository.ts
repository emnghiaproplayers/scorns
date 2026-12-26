import type { PrismaClient } from '@scorns/db';
import { INGREDIENT_PRICE_CHANGED } from '@scorns/domain/costing';
import type { IngredientUnit } from '@scorns/shared/ingredients';

/** Newest first: the first row is the current price. */
const newestFirst = [{ effectiveFrom: 'desc' as const }, { createdAt: 'desc' as const }];
/** More prices than one ingredient will collect in years. */
const HISTORY_LIMIT = 500;

export type PriceRow = {
  id: string;
  packPriceVnd: number;
  packSize: number;
  effectiveFrom: Date;
  createdBy: { name: string } | null;
};

export type IngredientRow = {
  id: string;
  name: unknown;
  unit: IngredientUnit;
  /** The current price and the one before it. */
  prices: PriceRow[];
};

export type PriceData = { packPriceVnd: number; packSize: number; effectiveFrom: Date };
type Name = { vi: string; en: string };

const price = {
  id: true,
  packPriceVnd: true,
  packSize: true,
  effectiveFrom: true,
  createdBy: { select: { name: true } },
} as const;

const ingredient = {
  id: true,
  name: true,
  unit: true,
  prices: { select: price, orderBy: newestFirst, take: 2 },
} as const;

export function createIngredientRepository(prisma: PrismaClient) {
  return {
    list(): Promise<IngredientRow[]> {
      return prisma.ingredient.findMany({ select: ingredient });
    },

    create(
      actorId: string,
      data: { name: Name; unit: IngredientUnit; price: PriceData },
    ): Promise<IngredientRow> {
      return prisma.ingredient.create({
        data: {
          name: data.name,
          unit: data.unit,
          prices: { create: { ...data.price, createdById: actorId } },
        },
        select: ingredient,
      });
    },

    async rename(id: string, name: Name): Promise<IngredientRow | null> {
      const { count } = await prisma.ingredient.updateMany({ where: { id }, data: { name } });
      return count ? prisma.ingredient.findUnique({ where: { id }, select: ingredient }) : null;
    },

    /** Adds a price and writes down who did, together or not at all. */
    addPrice(actorId: string, id: string, data: PriceData): Promise<IngredientRow | null> {
      return prisma.$transaction(
        async (tx) => {
          const current = await tx.ingredient.findUnique({ where: { id }, select: ingredient });
          if (!current) return null;
          await tx.ingredientPrice.create({
            data: { ...data, ingredientId: id, createdById: actorId },
          });
          const [before] = current.prices;
          await tx.auditLog.create({
            data: {
              actorId,
              action: INGREDIENT_PRICE_CHANGED,
              entity: 'ingredient',
              entityId: id,
              before: before
                ? { packPriceVnd: before.packPriceVnd, packSize: before.packSize }
                : {},
              after: {
                packPriceVnd: data.packPriceVnd,
                packSize: data.packSize,
                effectiveFrom: data.effectiveFrom.toISOString().slice(0, 10),
              },
            },
          });
          return tx.ingredient.findUnique({ where: { id }, select: ingredient });
        },
        { maxWait: 15_000, timeout: 20_000 },
      );
    },

    /** Every price of one ingredient, newest first; null when there is no such ingredient. */
    async history(id: string): Promise<PriceRow[] | null> {
      const found = await prisma.ingredient.findUnique({
        where: { id },
        select: {
          prices: { select: price, orderBy: newestFirst, take: HISTORY_LIMIT },
        },
      });
      return found?.prices ?? null;
    },
  };
}

export type IngredientRepository = ReturnType<typeof createIngredientRepository>;
