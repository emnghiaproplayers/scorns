export const BATCH_STATUSES = ['PLANNED', 'BAKING', 'OUT', 'SOLD_OUT', 'CANCELLED'] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];

/** What a baker can press on a batch. Moving between OUT and SOLD_OUT follows the stock by itself. */
export const BATCH_ACTIONS = ['START', 'OUT', 'CANCEL'] as const;
export type BatchAction = (typeof BATCH_ACTIONS)[number];

const MINUTE_MS = 60 * 1000;
/** Public reservations open this long before the batch leaves the oven (plan 9.1). */
export const PUBLIC_RESERVE_LEAD_MINUTES = 60;
/** Gold members and early-pass holders may reserve this much earlier than everyone else. */
export const EARLY_RESERVE_LEAD_MINUTES = 10;

type Stock = { quantity: number; reservedQty: number; soldQty: number };

/** Portions still free: the total, minus those held for a customer, minus those sold. */
export function availableQty({ quantity, reservedQty, soldQty }: Stock): number {
  return Math.max(0, quantity - reservedQty - soldQty);
}

const nextStatus: Record<BatchStatus, Partial<Record<BatchAction, BatchStatus>>> = {
  PLANNED: { START: 'BAKING', CANCEL: 'CANCELLED' },
  BAKING: { OUT: 'OUT', CANCEL: 'CANCELLED' },
  OUT: {},
  SOLD_OUT: {},
  CANCELLED: {},
};

/** The status after a baker's action, or null when that action is not allowed from here. */
export function applyBatchAction(status: BatchStatus, action: BatchAction): BatchStatus | null {
  return nextStatus[status][action] ?? null;
}

/** Whether the schedule and quantity of a batch may still be edited. */
export function isBatchEditable(status: BatchStatus): boolean {
  return status === 'PLANNED' || status === 'BAKING';
}

/** When reservations open for everyone, and a little earlier for members with early access. */
export function defaultReserveWindows(scheduledOutAt: Date): {
  publicReserveFrom: Date;
  earlyReserveFrom: Date;
} {
  const publicReserveFrom = new Date(
    scheduledOutAt.getTime() - PUBLIC_RESERVE_LEAD_MINUTES * MINUTE_MS,
  );
  const earlyReserveFrom = new Date(
    publicReserveFrom.getTime() - EARLY_RESERVE_LEAD_MINUTES * MINUTE_MS,
  );
  return { publicReserveFrom, earlyReserveFrom };
}

/** A batch shown to customers is one that is still to come or on the shelf. */
export function isBatchOnSale(status: BatchStatus): boolean {
  return status === 'PLANNED' || status === 'BAKING' || status === 'OUT';
}

/** Whether a customer may hold portions yet. Members with early access open ten minutes sooner. */
export function isReserveOpen(
  batch: { publicReserveFrom: Date; earlyReserveFrom: Date },
  at: Date,
  hasEarlyAccess = false,
): boolean {
  const opensAt = hasEarlyAccess ? batch.earlyReserveFrom : batch.publicReserveFrom;
  return at.getTime() >= opensAt.getTime();
}
