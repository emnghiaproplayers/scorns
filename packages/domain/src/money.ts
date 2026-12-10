const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

/** Formats an amount of money for display. Money is always a whole number of VND. */
export function formatVnd(amountVnd: number): string {
  if (!Number.isSafeInteger(amountVnd)) {
    throw new RangeError(`VND amount must be an integer, got ${amountVnd}`);
  }
  return vndFormatter.format(amountVnd);
}
