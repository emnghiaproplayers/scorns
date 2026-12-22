import { describe, expect, it } from 'vitest';
import { newVoucherCode, refundVoucher } from './voucher';

const NOW = new Date('2026-12-21T10:00:00Z');

describe('refundVoucher', () => {
  it('gives back the whole order for 30 days', () => {
    const voucher = refundVoucher(116_000, NOW);
    expect(voucher.valueVnd).toBe(116_000);
    expect(voucher.expiresAt.toISOString()).toBe('2027-01-20T10:00:00.000Z');
  });
});

describe('newVoucherCode', () => {
  it('has the right length and no look-alike characters', () => {
    const code = newVoucherCode();
    expect(code).toHaveLength(10);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });
});
