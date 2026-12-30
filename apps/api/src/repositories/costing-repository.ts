import type { PrismaClient } from '@scorns/db';
import type { IngredientUnit } from '@scorns/shared/ingredients';

export type CostRow = {
  productId: string;
  name: unknown;
  priceVnd: number;
  unitCostVnd: number;
  shares: unknown;
};

export type UsedIngredientRow = {
  id: string;
  name: unknown;
  unit: IngredientUnit;
  prices: { packPriceVnd: number; packSize: number }[];
};

export function createCostingRepository(prisma: PrismaClient) {
  return {
    /**
     * The cost of one piece of every product, added up by the database in one query. It follows
     * recipeCost() in the domain package; `test:costing` checks that both give the same numbers.
     */
    costs(): Promise<CostRow[]> {
      return prisma.$queryRaw<CostRow[]>`
        WITH current_price AS (
          SELECT DISTINCT ON (ingredient_id) ingredient_id, pack_price_vnd, pack_size
          FROM ingredient_price
          ORDER BY ingredient_id, effective_from DESC, created_at DESC
        ),
        line AS (
          SELECT item.recipe_id, item.ingredient_id,
            item.quantity::float8 * (100 + item.waste_percent) * price.pack_price_vnd
              / (100::float8 * price.pack_size * recipe.yield_qty) AS share
          FROM recipe_item item
          JOIN recipe ON recipe.id = item.recipe_id
          LEFT JOIN current_price price ON price.ingredient_id = item.ingredient_id
        )
        SELECT product.id AS "productId", product.name, product.price_vnd AS "priceVnd",
          recipe.packaging_cost_vnd + SUM(line.share) AS "unitCostVnd",
          jsonb_object_agg(line.ingredient_id, line.share) AS shares
        FROM product
        JOIN recipe ON recipe.product_id = product.id
        JOIN line ON line.recipe_id = recipe.id
        WHERE product.is_active AND product.price_vnd > 0
        GROUP BY product.id, recipe.id
        -- A line without a price would make the cost look lower than it is.
        HAVING bool_and(line.share IS NOT NULL)`;
    },

    ingredients(): Promise<UsedIngredientRow[]> {
      return prisma.ingredient.findMany({
        where: { recipeItems: { some: {} } },
        select: {
          id: true,
          name: true,
          unit: true,
          prices: {
            select: { packPriceVnd: true, packSize: true },
            orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
            take: 1,
          },
        },
      });
    },

    countOnSale(): Promise<number> {
      return prisma.product.count({ where: { isActive: true } });
    },
  };
}

export type CostingRepository = ReturnType<typeof createCostingRepository>;
