import { MAX_ORDER_LINES, MAX_PER_BATCH } from './order';

export type ReorderBatch = {
  id: string;
  productSlug: string;
  status: string;
  available: number;
  scheduledOutAt: string;
  publicReserveFrom: string;
};

export type ReorderPlan = {
  lines: { bakeBatchId: string; quantity: number }[];
  /** Products with no batch to hold today, or not enough portions for all that was asked. */
  missing: string[];
};

const OPEN = ['PLANNED', 'BAKING', 'OUT'];

/**
 * Fits an old order onto today's batches: each product goes to the earliest batch that can still be
 * held. Only a suggestion for the cart; the server checks the stock again when the order is placed.
 */
export function planReorder(
  items: { productSlug: string; quantity: number }[],
  batches: ReorderBatch[],
  now: Date,
): ReorderPlan {
  const wanted = new Map<string, number>();
  for (const item of items) {
    wanted.set(item.productSlug, (wanted.get(item.productSlug) ?? 0) + item.quantity);
  }
  const earliest = [...batches]
    .filter(
      (batch) =>
        OPEN.includes(batch.status) &&
        batch.available > 0 &&
        new Date(batch.publicReserveFrom) <= now &&
        // A planned batch past its time is running late and can not be held.
        (batch.status !== 'PLANNED' || new Date(batch.scheduledOutAt) > now),
    )
    .sort((a, b) => a.scheduledOutAt.localeCompare(b.scheduledOutAt));

  const lines: ReorderPlan['lines'] = [];
  const missing: string[] = [];
  for (const [slug, quantity] of wanted) {
    const batch = earliest.find((item) => item.productSlug === slug);
    const fits = batch ? Math.min(quantity, batch.available, MAX_PER_BATCH) : 0;
    if (batch && lines.length < MAX_ORDER_LINES) {
      lines.push({ bakeBatchId: batch.id, quantity: fits });
      if (fits < quantity) missing.push(slug);
    } else {
      missing.push(slug);
    }
  }
  return { lines, missing };
}
