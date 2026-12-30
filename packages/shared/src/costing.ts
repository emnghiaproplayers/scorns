// What each product on the menu costs to make, for the admin's margin report.
import { z } from 'zod';
import { localizedTextSchema } from './catalog';
import { ingredientUnitSchema } from './ingredients';

export const costingSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string(),
      name: localizedTextSchema,
      priceVnd: z.number().int(),
      /** One piece, packaging included; not rounded. */
      unitCostVnd: z.number(),
      /** The part of that cost each ingredient makes up, by ingredient id. */
      shares: z.record(z.string(), z.number()),
    }),
  ),
  /** The ingredients some recipe uses, with the current price of one unit. */
  ingredients: z.array(
    z.object({
      id: z.string(),
      name: localizedTextSchema,
      unit: ingredientUnitSchema,
      unitCostVnd: z.number(),
    }),
  ),
  /** Products on sale that can not be worked out, for want of a recipe. */
  withoutRecipe: z.number().int().min(0),
});

export type Costing = z.infer<typeof costingSchema>;
