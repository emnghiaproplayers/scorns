/** Days a refund voucher can be used after it is issued. */
export const NO_SHOW_VOUCHER_DAYS = 30;
/** Share of the order total given back as a voucher when nobody collects the order. */
export const NO_SHOW_VOUCHER_PERCENT = 100;

/** The voucher a customer earns when a ready order is not collected in time. */
export function noShowVoucher(
  orderTotalVnd: number,
  issuedAt: Date,
): { valueVnd: number; expiresAt: Date } {
  return {
    valueVnd: Math.floor((orderTotalVnd * NO_SHOW_VOUCHER_PERCENT) / 100),
    expiresAt: new Date(issuedAt.getTime() + NO_SHOW_VOUCHER_DAYS * 24 * 60 * 60 * 1000),
  };
}

/** True once the customer's time to collect a ready order has run out. */
export const isPickupOverdue = (deadline: Date | null, now: Date): boolean =>
  deadline !== null && deadline.getTime() <= now.getTime();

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
