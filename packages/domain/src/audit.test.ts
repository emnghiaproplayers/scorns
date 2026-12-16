import { describe, expect, it } from 'vitest';
import { PRODUCT_PRICE_CHANGED, priceChangeAudit } from './audit';

describe('priceChangeAudit', () => {
  it('records the old and the new price when the price changes', () => {
    expect(priceChangeAudit(30_000, 35_000)).toEqual({
      action: PRODUCT_PRICE_CHANGED,
      before: { priceVnd: 30_000 },
      after: { priceVnd: 35_000 },
    });
  });

  it('records nothing when the price stays the same', () => {
    expect(priceChangeAudit(30_000, 30_000)).toBeNull();
  });
});
