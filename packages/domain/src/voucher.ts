/** Days a refund voucher can be used after it is issued. */
export const REFUND_VOUCHER_DAYS = 30;
/** Share of the order total given back when staff cancel a paid order or mark it a no-show. */
export const REFUND_VOUCHER_PERCENT = 100;

/**
 * The voucher a customer gets for a paid order they will not receive. It covers everything they paid
 * with: the money they transferred and any voucher they used on that order.
 */
export function refundVoucher(
  order: { totalVnd: number; discountVnd: number },
  issuedAt: Date,
): { valueVnd: number; expiresAt: Date } {
  return {
    valueVnd: Math.floor(((order.totalVnd + order.discountVnd) * REFUND_VOUCHER_PERCENT) / 100),
    expiresAt: new Date(issuedAt.getTime() + REFUND_VOUCHER_DAYS * 24 * 60 * 60 * 1000),
  };
}

/** What is left of a voucher that was worth more than the order it was used on. */
export const voucherRemainder = (valueVnd: number, discountVnd: number): number =>
  Math.max(0, valueVnd - discountVnd);

/** Not yet used on an order, and not past its date. */
export const isVoucherUsable = (
  voucher: { usedAt: Date | null; expiresAt: Date },
  at: Date,
): boolean => voucher.usedAt === null && voucher.expiresAt.getTime() > at.getTime();

// Same readable alphabet as order codes (no 0/O/1/I); longer, because a voucher is worth money.
const VOUCHER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const VOUCHER_CODE_LENGTH = 10;

/** A code such as `VK7Q2MX9RT`. `random` returns [0, 1); pass a secure source in production. */
export function newVoucherCode(random: () => number = Math.random): string {
  let code = 'V';
  for (let i = 1; i < VOUCHER_CODE_LENGTH; i++) {
    code += VOUCHER_ALPHABET[Math.floor(random() * VOUCHER_ALPHABET.length)];
  }
  return code;
}
