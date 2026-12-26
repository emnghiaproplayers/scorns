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

export const REHEAT_DEVICES = ['AIR_FRYER', 'OVEN'] as const;
export const reheatDeviceSchema = z.enum(REHEAT_DEVICES);

export const reheatGuideSchema = z.object({
  device: reheatDeviceSchema,
  temperatureC: z.number().int().min(60).max(300),
  durationSec: z.number().int().min(10).max(3600),
  steps: z.array(localizedTextSchema),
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
  reheat: z.array(reheatGuideSchema),
  /** Hot item that customers may hold ahead of the oven; plain ones are sold at the counter only. */
  reservable: z.boolean(),
  /** Minutes in the oven, when the product is baked. */
  bakeMinutes: z.number().int().nullable(),
  /** Hours the product stays at its best. */
  shelfLifeHours: z.number().int().nullable(),
});

/** What the admin sees in the admin: everything in the public shape, plus the hidden ones. */
export const adminProductSchema = productSchema.extend({ isActive: z.boolean() });

export const adminProductListSchema = z.object({
  items: z.array(adminProductSchema),
  /** How many there are over all pages. */
  total: z.number().int(),
});

const slugSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, digits and dashes only');

/** Input text must be filled in for both languages. */
const localizedInput = (max: number) =>
  z.object({ vi: z.string().trim().min(1).max(max), en: z.string().trim().min(1).max(max) });

const imageUrlSchema = z
  .url()
  .max(500)
  .refine((url) => url.startsWith('https://'), 'images must be served over https');

export const productInputSchema = z.object({
  slug: slugSchema,
  categorySlug: slugSchema,
  name: localizedInput(120),
  description: localizedInput(2000),
  priceVnd: z.number().int().min(0).max(100_000_000),
  allergens: z.array(allergenSchema).max(ALLERGENS.length),
  storageNotes: localizedInput(500),
  imageUrls: z.array(imageUrlSchema).max(8),
  isActive: z.boolean(),
  reheat: z.array(reheatGuideSchema).max(REHEAT_DEVICES.length),
  reservable: z.boolean(),
  bakeMinutes: z.number().int().min(1).max(600).nullable(),
  shelfLifeHours: z
    .number()
    .int()
    .min(1)
    .max(24 * 60)
    .nullable(),
});

export const productUpdateSchema = productInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'nothing to update');

export const categoryInputSchema = z.object({
  slug: slugSchema,
  name: localizedInput(80),
  sortOrder: z.number().int().min(0).max(1000),
});

export const categoryUpdateSchema = categoryInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'nothing to update');

/** Lets the browser upload one image straight to Cloudinary; the secret never leaves the API. */
export const uploadSignatureSchema = z.object({
  cloudName: z.string(),
  apiKey: z.string(),
  timestamp: z.number().int(),
  folder: z.string(),
  signature: z.string(),
});

export const categoryListSchema = z.object({ items: z.array(categorySchema) });

export const productListSchema = z.object({
  items: z.array(productSchema),
  /** Pass back as `cursor` to get the next page; `null` on the last one. */
  nextCursor: z.string().nullable(),
});

export const productQuerySchema = z.object({
  category: z.string().min(1).max(64).optional(),
  /** Comma-separated allergens the product must not contain, for example `GLUTEN,DAIRY`. */
  exclude: z
    .string()
    .max(64)
    .optional()
    .transform((value) => (value ? value.split(',') : []))
    .pipe(z.array(allergenSchema).max(ALLERGENS.length)),
  cursor: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ReheatGuide = z.infer<typeof reheatGuideSchema>;
export type AdminProduct = z.infer<typeof adminProductSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdate = z.infer<typeof productUpdateSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryUpdate = z.infer<typeof categoryUpdateSchema>;
export type UploadSignature = z.infer<typeof uploadSignatureSchema>;
export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type Allergen = z.infer<typeof allergenSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductList = z.infer<typeof productListSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
