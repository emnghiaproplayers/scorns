import type { PrismaClient } from '@scorns/db';
import { RECIPE_SAVED } from '@scorns/domain/costing';
import type { IngredientUnit } from '@scorns/shared/ingredients';
import type { RecipeInput } from '@scorns/shared/recipes';

export type RecipeRow = {
  yieldQty: number;
  packagingCostVnd: number;
  items: {
    ingredientId: string;
    quantity: number;
    wastePercent: number;
    ingredient: { name: unknown; unit: IngredientUnit };
  }[];
};

export type ProductRecipeRow = { id: string; name: unknown; recipe: RecipeRow | null };

export type RecipeSummaryRow = {
  id: string;
  name: unknown;
  recipe: { yieldQty: number; _count: { items: number } } | null;
};

const line = { ingredientId: true, quantity: true, wastePercent: true } as const;

const withRecipe = {
  id: true,
  name: true,
  recipe: {
    select: {
      yieldQty: true,
      packagingCostVnd: true,
      items: {
        select: { ...line, ingredient: { select: { name: true, unit: true } } },
        orderBy: { position: 'asc' as const },
      },
    },
  },
} as const;

export function createRecipeRepository(prisma: PrismaClient) {
  return {
    list(): Promise<RecipeSummaryRow[]> {
      return prisma.product.findMany({
        select: {
          id: true,
          name: true,
          recipe: { select: { yieldQty: true, _count: { select: { items: true } } } },
        },
      });
    },

    find(productId: string): Promise<ProductRecipeRow | null> {
      return prisma.product.findUnique({ where: { id: productId }, select: withRecipe });
    },

    /** How many of these ingredient ids exist. */
    countIngredients(ids: string[]): Promise<number> {
      return prisma.ingredient.count({ where: { id: { in: ids } } });
    },

    /** Replaces the whole recipe and writes down who did, together or not at all. */
    save(actorId: string, productId: string, input: RecipeInput): Promise<ProductRecipeRow | null> {
      const { items, ...numbers } = input;
      return prisma.$transaction(
        async (tx) => {
          const product = await tx.product.findUnique({
            where: { id: productId },
            select: {
              recipe: {
                select: {
                  yieldQty: true,
                  packagingCostVnd: true,
                  items: { select: line, orderBy: { position: 'asc' } },
                },
              },
            },
          });
          if (!product) return null;
          const { id } = await tx.recipe.upsert({
            where: { productId },
            create: { productId, ...numbers },
            update: numbers,
            select: { id: true },
          });
          await tx.recipeItem.deleteMany({ where: { recipeId: id } });
          await tx.recipeItem.createMany({
            data: items.map((item, position) => ({ ...item, position, recipeId: id })),
          });
          await tx.auditLog.create({
            data: {
              actorId,
              action: RECIPE_SAVED,
              entity: 'recipe',
              entityId: productId,
              before: product.recipe ?? {},
              after: input,
            },
          });
          return tx.product.findUnique({ where: { id: productId }, select: withRecipe });
        },
        { maxWait: 15_000, timeout: 20_000 },
      );
    },
  };
}

export type RecipeRepository = ReturnType<typeof createRecipeRepository>;
