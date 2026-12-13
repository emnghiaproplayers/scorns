import { z } from 'zod';

/** Bilingual catalog text, stored in the database as `{ vi, en }`. */
export const localizedTextSchema = z.object({ vi: z.string(), en: z.string() });

export const ALLERGENS = ['GLUTEN', 'DAIRY', 'EGG', 'NUTS'] as const;
export const allergenSchema = z.enum(ALLERGENS);

export const categorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: localizedTextSchema,
  sortOrder: z.number().int(),
});

export const productSchema = z.object({
  id: z.string(),
  slug: z.string(),
  categorySlug: z.string(),
  name: localizedTextSchema,
  description: localizedTextSchema,
  /** Whole Vietnamese dong. */
  priceVnd: z.number().int().nonnegative(),
  allergens: z.array(allergenSchema),
  storageNotes: localizedTextSchema,
  imageUrls: z.array(z.string()),
});

export const categoryListSchema = z.object({ items: z.array(categorySchema) });

export const productListSchema = z.object({
  items: z.array(productSchema),
  /** Pass back as `cursor` to get the next page; `null` on the last one. */
  nextCursor: z.string().nullable(),
});

export const productQuerySchema = z.object({
  category: z.string().min(1).max(64).optional(),
  cursor: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type Allergen = z.infer<typeof allergenSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductList = z.infer<typeof productListSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
