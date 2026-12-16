/** One line for the audit log: what changed and what it was before and after. */
export type AuditEntry = {
  action: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
};

export const PRODUCT_PRICE_CHANGED = 'PRODUCT_PRICE_CHANGED';

/** A price change must leave a trace; any other edit does not. */
export function priceChangeAudit(beforeVnd: number, afterVnd: number): AuditEntry | null {
  if (beforeVnd === afterVnd) return null;
  return {
    action: PRODUCT_PRICE_CHANGED,
    before: { priceVnd: beforeVnd },
    after: { priceVnd: afterVnd },
  };
}
