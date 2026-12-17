import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * A socket has no session cookie (the API is on another origin), so the order endpoint hands the owner
 * of an order a signed token, and only its holder may listen to that order.
 */
export function createOrderWatch(secret: string) {
  const sign = (orderId: string) =>
    createHmac('sha256', secret).update(orderId).digest('base64url');
  return {
    sign,
    check(orderId: string, token: string): boolean {
      const expected = Buffer.from(sign(orderId));
      const received = Buffer.from(token);
      return expected.length === received.length && timingSafeEqual(expected, received);
    },
  };
}

export type OrderWatch = ReturnType<typeof createOrderWatch>;
