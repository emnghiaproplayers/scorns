// Ingredients and what they cost, as the admin manages them.
import { z } from 'zod';
import { localizedTextSchema } from './catalog';
import { LOCALES } from './locales';
import { pageQuerySchema } from './pages';

export const INGREDIENT_UNITS = ['G', 'ML', 'PCS'] as const;
export const ingredientUnitSchema = z.enum(INGREDIENT_UNITS);

export const INGREDIENTS_PER_PAGE = 8;
export const PRICES_PER_PAGE = 5;

const nameInput = z.object({
  vi: z.string().trim().min(1).max(80),
  en: z.string().trim().min(1).max(80),
});

export const priceInputSchema = z.object({
  packPriceVnd: z.number().int().min(1).max(1_000_000_000),
  /** How many grams, millilitres or pieces one pack holds. */
  packSize: z.number().int().min(1).max(10_000_000),
  /** A day on the shop's calendar; not in the future. */
  effectiveFrom: z.iso.date(),
});

export const newIngredientSchema = z.object({
  name: nameInput,
  unit: ingredientUnitSchema,
  price: priceInputSchema,
});

/** The unit is fixed once an ingredient exists: every price is counted in it. */
export const ingredientRenameSchema = z.object({ name: nameInput });

export const ingredientSchema = z.object({
  id: z.string(),
  name: localizedTextSchema,
  unit: ingredientUnitSchema,
  price: priceInputSchema,
  /** Unit price against the price before it, in percent; null for the first price. */
  changePercent: z.number().int().nullable(),
});

export const ingredientListSchema = z.object({
  items: z.array(ingredientSchema),
  total: z.number().int(),
});

export const ingredientQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(80).optional(),
  /** The language to sort the names in. */
  locale: z.enum(LOCALES).optional(),
});

export const ingredientPriceSchema = priceInputSchema.extend({
  id: z.string(),
  changePercent: z.number().int().nullable(),
  /** Who entered it; null for the sample data and deleted accounts. */
  by: z.string().nullable(),
});

export const priceHistorySchema = z.object({
  items: z.array(ingredientPriceSchema),
  total: z.number().int(),
  /** The newest prices, oldest first, for the line chart. */
  trend: z.array(priceInputSchema),
});

export type IngredientUnit = z.infer<typeof ingredientUnitSchema>;
export type PriceInput = z.infer<typeof priceInputSchema>;
export type NewIngredient = z.infer<typeof newIngredientSchema>;
export type IngredientRename = z.infer<typeof ingredientRenameSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
export type IngredientList = z.infer<typeof ingredientListSchema>;
export type IngredientQuery = z.infer<typeof ingredientQuerySchema>;
export type IngredientPrice = z.infer<typeof ingredientPriceSchema>;
export type PriceHistory = z.infer<typeof priceHistorySchema>;
