import { describe, expect, it } from 'vitest';
import { isPickupOverdue, newVoucherCode, noShowVoucher } from './voucher';

const NOW = new Date('2026-12-21T10:00:00Z');

describe('noShowVoucher', () => {
  it('gives back the whole order for 30 days', () => {
    const voucher = noShowVoucher(116_000, NOW);
    expect(voucher.valueVnd).toBe(116_000);
    expect(voucher.expiresAt.toISOString()).toBe('2027-01-20T10:00:00.000Z');
  });
});

describe('isPickupOverdue', () => {
  it('is overdue exactly at the deadline and after', () => {
    expect(isPickupOverdue(new Date(NOW.getTime() - 1), NOW)).toBe(true);
    expect(isPickupOverdue(NOW, NOW)).toBe(true);
    expect(isPickupOverdue(new Date(NOW.getTime() + 1), NOW)).toBe(false);
  });
  it('is never overdue without a deadline', () => {
    expect(isPickupOverdue(null, NOW)).toBe(false);
  });
});

describe('newVoucherCode', () => {
  it('has the right length and no look-alike characters', () => {
    const code = newVoucherCode();
    expect(code).toHaveLength(10);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });
});
