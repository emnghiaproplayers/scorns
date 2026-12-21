import { z } from 'zod';
import { localizedTextSchema, productSchema } from './catalog';

// Hand-written to match BATCH_STATUSES in @scorns/domain: shared holds only contracts, not rules.
export const BATCH_STATUS_VALUES = ['PLANNED', 'BAKING', 'OUT', 'SOLD_OUT', 'CANCELLED'] as const;
export const batchStatusSchema = z.enum(BATCH_STATUS_VALUES);

export const BATCH_ACTION_VALUES = ['START', 'OUT', 'CANCEL'] as const;
export const batchActionSchema = z.enum(BATCH_ACTION_VALUES);

/** What the admin and bakers see: every number, for the Vietnam day they asked for. */
export const bakeBatchSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productSlug: z.string(),
  productName: localizedTextSchema,
  /** Minutes in the oven for this product, if the admin has set it. */
  bakeMinutes: z.number().int().nullable(),
  quantity: z.number().int(),
  reservedQty: z.number().int(),
  soldQty: z.number().int(),
  /** quantity - reservedQty - soldQty, worked out by the API. */
  available: z.number().int(),
  status: batchStatusSchema,
  scheduledOutAt: z.string(),
  outAt: z.string().nullable(),
  earlyReserveFrom: z.string(),
  publicReserveFrom: z.string(),
});

export const bakeBatchListSchema = z.object({ items: z.array(bakeBatchSchema) });

/** Vietnam calendar day, `YYYY-MM-DD`. Without it the API answers for today. */
export const bakeQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const bakeBatchInputSchema = z.object({
  productId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(500),
  /** An instant, for example `2026-12-16T08:30:00.000Z`; the website converts from Vietnam time. */
  scheduledOutAt: z.iso.datetime(),
});

export const bakeBatchUpdateSchema = bakeBatchInputSchema
  .pick({ quantity: true, scheduledOutAt: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'nothing to update');

export const bakeActionBodySchema = z.object({ action: batchActionSchema });

/** The part of a batch a customer may see: when it comes out and how many portions are free. */
export const productBatchSchema = z.object({
  id: z.string(),
  scheduledOutAt: z.string(),
  /** When holding opens for everyone (ISO 8601). */
  publicReserveFrom: z.string(),
  status: batchStatusSchema,
  available: z.number().int(),
});

/** One product with today's batches, for its own page. */
export const productDetailSchema = productSchema.extend({ batches: z.array(productBatchSchema) });

/** One batch on the live oven board: what a visitor needs to decide, nothing about who holds what. */
export const ovenBatchSchema = z.object({
  id: z.string(),
  productSlug: z.string(),
  productName: localizedTextSchema,
  imageUrl: z.string().nullable(),
  unitPriceVnd: z.number().int(),
  scheduledOutAt: z.string(),
  /** When it really left the oven; null until then. */
  outAt: z.string().nullable(),
  publicReserveFrom: z.string(),
  status: batchStatusSchema,
  available: z.number().int(),
});

export const ovenBoardSchema = z.object({
  /** The socket room to listen to. */
  branchId: z.string(),
  serverTime: z.string(),
  batches: z.array(ovenBatchSchema),
});

export type OvenBatch = z.infer<typeof ovenBatchSchema>;
export type OvenBoard = z.infer<typeof ovenBoardSchema>;
export type ProductDetail = z.infer<typeof productDetailSchema>;
export type BakeBatch = z.infer<typeof bakeBatchSchema>;
export type BakeBatchInput = z.infer<typeof bakeBatchInputSchema>;
export type BakeBatchUpdate = z.infer<typeof bakeBatchUpdateSchema>;
export type BakeQuery = z.infer<typeof bakeQuerySchema>;
export type BatchAction = z.infer<typeof batchActionSchema>;
export type ProductBatch = z.infer<typeof productBatchSchema>;
