import { describe, expect, it } from 'vitest';
import { isVoucherUsable, newVoucherCode, refundVoucher, voucherRemainder } from './voucher';

const NOW = new Date('2026-12-21T10:00:00Z');

describe('refundVoucher', () => {
  it('gives back the whole order for 30 days', () => {
    const voucher = refundVoucher({ totalVnd: 116_000, discountVnd: 0 }, NOW);
    expect(voucher.valueVnd).toBe(116_000);
    expect(voucher.expiresAt.toISOString()).toBe('2027-01-20T10:00:00.000Z');
  });
});

describe('a voucher used on an order', () => {
  it('comes back in full when that order is cancelled', () => {
    expect(refundVoucher({ totalVnd: 16_000, discountVnd: 100_000 }, NOW).valueVnd).toBe(116_000);
    expect(refundVoucher({ totalVnd: 0, discountVnd: 58_000 }, NOW).valueVnd).toBe(58_000);
  });

  it('keeps what the order did not need', () => {
    expect(voucherRemainder(100_000, 58_000)).toBe(42_000);
    expect(voucherRemainder(50_000, 50_000)).toBe(0);
  });

  it('can be used once, before its date', () => {
    const fresh = { usedAt: null, expiresAt: new Date('2026-12-22T00:00:00Z') };
    expect(isVoucherUsable(fresh, NOW)).toBe(true);
    expect(isVoucherUsable({ ...fresh, usedAt: NOW }, NOW)).toBe(false);
    expect(isVoucherUsable(fresh, fresh.expiresAt)).toBe(false);
  });
});

describe('newVoucherCode', () => {
  it('has the right length and no look-alike characters', () => {
    const code = newVoucherCode();
    expect(code).toHaveLength(10);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });
});
