// Recipes: what one batch of a product is made of.
import { z } from 'zod';
import { localizedTextSchema } from './catalog';
import { ingredientUnitSchema } from './ingredients';
import { LOCALES } from './locales';
import { pageQuerySchema } from './pages';

export const RECIPES_PER_PAGE = 8;
export const MAX_RECIPE_ITEMS = 50;

const recipeItemInputSchema = z.object({
  ingredientId: z.string().min(1),
  /** Per batch, in the ingredient's unit. */
  quantity: z.number().int().min(1).max(10_000_000),
  wastePercent: z.number().int().min(0).max(100),
});

/** The whole recipe is saved at once, replacing what was there. */
export const recipeInputSchema = z.object({
  yieldQty: z.number().int().min(1).max(10_000),
  packagingCostVnd: z.number().int().min(0).max(1_000_000),
  items: z
    .array(recipeItemInputSchema)
    .min(1)
    .max(MAX_RECIPE_ITEMS)
    .refine((items) => new Set(items.map((item) => item.ingredientId)).size === items.length, {
      message: 'An ingredient can only be listed once',
    }),
});

export const recipeSchema = z.object({
  productId: z.string(),
  name: localizedTextSchema,
  /** Null while nobody has written it. */
  recipe: z
    .object({
      yieldQty: z.number().int(),
      /** Money: left out for bakers. */
      packagingCostVnd: z.number().int().optional(),
      items: z.array(
        recipeItemInputSchema.extend({
          name: localizedTextSchema,
          unit: ingredientUnitSchema,
        }),
      ),
    })
    .nullable(),
});

export const recipeListSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string(),
      name: localizedTextSchema,
      yieldQty: z.number().int().nullable(),
      itemCount: z.number().int(),
    }),
  ),
  total: z.number().int(),
});

export const recipeQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(80).optional(),
  /** The language to sort the names in. */
  locale: z.enum(LOCALES).optional(),
});

export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeList = z.infer<typeof recipeListSchema>;
export type RecipeQuery = z.infer<typeof recipeQuerySchema>;
