import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * A socket has no session cookie (the API is on another origin), so the order endpoint hands the owner
 * of an order a signed token, and only its holder may listen to that order.
 */
export function createOrderWatch(secret: string) {
  const sign = (orderId: string) =>
    createHmac('sha256', secret).update(orderId).digest('base64url');
  /** The counter board's token carries its own expiry, so a staff member who left stops hearing. */
  const STAFF_TOKEN_MINUTES = 60;
  const staffSign = (expiresAt: number) => sign(`staff:${expiresAt}`);
  return {
    sign,
    signStaff(now: Date = new Date()): string {
      const expiresAt = now.getTime() + STAFF_TOKEN_MINUTES * 60_000;
      return `${expiresAt}.${staffSign(expiresAt)}`;
    },
    checkStaff(token: string, now: Date = new Date()): boolean {
      const [expiry = '', proof = ''] = token.split('.');
      const expiresAt = Number(expiry);
      if (!Number.isFinite(expiresAt) || expiresAt <= now.getTime()) return false;
      const expected = Buffer.from(staffSign(expiresAt));
      const received = Buffer.from(proof);
      return expected.length === received.length && timingSafeEqual(expected, received);
    },
    check(orderId: string, token: string): boolean {
      const expected = Buffer.from(sign(orderId));
      const received = Buffer.from(token);
      return expected.length === received.length && timingSafeEqual(expected, received);
    },
  };
}

export type OrderWatch = ReturnType<typeof createOrderWatch>;
