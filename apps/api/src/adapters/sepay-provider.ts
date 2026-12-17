import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

/** What the customer needs in order to pay one order by bank transfer. */
export type PaymentIntent = {
  qrUrl: string;
  transferNote: string;
  accountNumber: string;
  bankCode: string;
  amountVnd: number;
};

/** A transaction the provider reported, in our own words. */
export type IncomingPayment = {
  externalId: string;
  incoming: boolean;
  amountVnd: number;
  content: string;
};

export type PaymentProvider = {
  name: string;
  intent: (order: { code: string; totalVnd: number }) => PaymentIntent;
  /** Whether the request really comes from the provider and is recent. */
  verify: (headers: Headers, rawBody: string, now: Date) => boolean;
  /** Null when the body is not a transaction we understand. */
  parse: (rawBody: string) => IncomingPayment | null;
};

/** What the customer types (and the QR fills in) so the transfer can be matched to the order. */
export const transferNote = (code: string) => `SCN${code}`;

// Banks may glue other words around the note, so look for it anywhere in the memo.
export const orderCodeIn = (content: string): string | null =>
  /SCN([A-HJ-NP-Z2-9]{6})/.exec(content.toUpperCase())?.[1] ?? null;

/** Deliveries older or newer than this are refused, so a captured request cannot be replayed. */
const TOLERANCE_SECONDS = 5 * 60;

// Fields from https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook
const payloadSchema = z.object({
  id: z.number().int(),
  content: z.string(),
  transferType: z.enum(['in', 'out']),
  transferAmount: z.number().int().positive(),
});

export function signSepayBody(secret: string, timestamp: number, rawBody: string): string {
  return `sha256=${createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')}`;
}

export function createSepayProvider(config: {
  webhookSecret: string;
  accountNumber: string;
  bankCode: string;
}): PaymentProvider {
  return {
    name: 'sepay',

    intent({ code, totalVnd }) {
      const query = new URLSearchParams({
        acc: config.accountNumber,
        bank: config.bankCode,
        amount: String(totalVnd),
        des: transferNote(code),
        template: 'compact',
      });
      return {
        qrUrl: `https://vietqr.app/img?${query}`,
        transferNote: transferNote(code),
        accountNumber: config.accountNumber,
        bankCode: config.bankCode,
        amountVnd: totalVnd,
      };
    },

    // HMAC-SHA256 over "{timestamp}.{raw body}" (developer.sepay.vn/en/sepay-webhooks/xac-thuc).
    verify(headers, rawBody, now) {
      const signature = headers.get('x-sepay-signature') ?? '';
      const timestamp = Number(headers.get('x-sepay-timestamp'));
      if (!Number.isInteger(timestamp)) return false;
      if (Math.abs(now.getTime() / 1000 - timestamp) > TOLERANCE_SECONDS) return false;
      const expected = Buffer.from(signSepayBody(config.webhookSecret, timestamp, rawBody));
      const received = Buffer.from(signature);
      return expected.length === received.length && timingSafeEqual(expected, received);
    },

    parse(rawBody) {
      let json: unknown;
      try {
        json = JSON.parse(rawBody);
      } catch {
        return null;
      }
      const result = payloadSchema.safeParse(json);
      if (!result.success) return null;
      return {
        externalId: String(result.data.id),
        incoming: result.data.transferType === 'in',
        amountVnd: result.data.transferAmount,
        content: result.data.content,
      };
    },
  };
}
