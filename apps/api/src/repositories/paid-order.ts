/** Portions are kept this long after the batch is due, for the customer to pick them up. */
export const PICKUP_GRACE_MINUTES = 30;

/** The time to collect a paid order by. Only an order the customer collects has one. */
export function pickupDeadlineFor(
  fulfillment: 'PICKUP' | 'DELIVERY',
  batches: { outAt: Date | null; scheduledOutAt: Date }[],
  graceMinutes: number = PICKUP_GRACE_MINUTES,
): Date | null {
  if (fulfillment === 'DELIVERY') return null;
  const due = Math.max(...batches.map((batch) => (batch.outAt ?? batch.scheduledOutAt).getTime()));
  return new Date(due + graceMinutes * 60_000);
}
