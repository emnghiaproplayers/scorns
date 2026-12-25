import type { Me } from '@scorns/shared/auth';
import { describe, expect, it } from 'vitest';
import { createSepayProvider, orderCodeIn, signSepayBody } from './adapters/sepay-provider';
import { createApp } from './app';
import type { PaymentRepository, ReceivedPayment } from './repositories/payment-repository';
import { createPaymentWebhook } from './services/payment-service';

const SECRET = 'a-test-webhook-secret';
const NOW = new Date('2026-12-16T07:40:00Z');
const provider = createSepayProvider({
  webhookSecret: SECRET,
  accountNumber: '0123456789',
  bankCode: 'MBBank',
});

const body = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    id: 92704,
    gateway: 'MBBank',
    content: 'SCNK7Q2MX chuyen tien',
    transferType: 'in',
    transferAmount: 116_000,
    ...overrides,
  });

const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

function setup(on = true) {
  const received: ReceivedPayment[] = [];
  const paid: string[] = [];
  const seen = new Set<string>();
  const repository: PaymentRepository = {
    settle: async (input) => {
      if (seen.has(input.externalId)) return { outcome: 'duplicate', orderId: null };
      seen.add(input.externalId);
      received.push(input);
      return input.orderCode
        ? { outcome: 'paid', orderId: 'o1' }
        : { outcome: 'ignored', orderId: null };
    },
  };
  const app = createApp({
    currentUser: async () => null as Me | null,
    updateProfile: async () => {},
    authHandler: async () => new Response('auth'),
    checkDatabase: async () => 'not_configured',
    catalog: {
      listCategories: async () => [],
      listProducts: async () => ({ items: [], nextCursor: null }),
      findProduct: async () => null,
    },
    adminCatalog: {
      listProducts: unavailable,
      createProduct: unavailable,
      updateProduct: unavailable,
      createCategory: unavailable,
      updateCategory: unavailable,
      signImageUpload: () => {
        throw new Error('not used in this test');
      },
    },
    adminBakes: { list: unavailable, create: unavailable, update: unavailable, act: unavailable },
    adminOrders: { list: unavailable, get: unavailable, act: unavailable },
    orders: { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable },
    paymentWebhook: on
      ? createPaymentWebhook(
          provider,
          repository,
          (id) => paid.push(id),
          () => NOW,
        )
      : undefined,
  });
  const send = (raw: string, { secret = SECRET, age = 0, signed = raw } = {}) => {
    const timestamp = Math.floor(NOW.getTime() / 1000) - age;
    return app.request('/webhooks/sepay', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-sepay-timestamp': String(timestamp),
        'x-sepay-signature': signSepayBody(secret, timestamp, signed),
      },
      body: raw,
    });
  };
  return { send, received, paid };
}

describe('POST /webhooks/sepay', () => {
  it('accepts a signed transfer and answers exactly what SePay expects', async () => {
    const { send, received, paid } = setup();
    const response = await send(body());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(received[0]).toMatchObject({
      externalId: '92704',
      orderCode: 'K7Q2MX',
      amountVnd: 116_000,
    });
    expect(paid).toEqual(['o1']);
  });

  it('counts a delivery sent twice only once, and still says success', async () => {
    const { send, received, paid } = setup();
    await send(body());
    const again = await send(body());
    expect(again.status).toBe(200);
    expect(received).toHaveLength(1);
    expect(paid).toEqual(['o1']);
  });

  it('refuses a wrong secret, a changed body and an old request', async () => {
    const { send, received } = setup();
    expect((await send(body(), { secret: 'someone-elses-secret' })).status).toBe(401);
    expect((await send(body({ transferAmount: 1 }), { signed: body() })).status).toBe(401);
    expect((await send(body(), { age: 6 * 60 })).status).toBe(401);
    expect(received).toHaveLength(0);
  });

  it('does not look for an order when money goes out', async () => {
    const { send, received, paid } = setup();
    expect((await send(body({ transferType: 'out' }))).status).toBe(200);
    expect(received[0]?.orderCode).toBeNull();
    expect(paid).toEqual([]);
  });

  it('refuses a body that is not a transaction', async () => {
    const { send } = setup();
    expect((await send('{"hello":1}')).status).toBe(400);
  });

  it('answers 503 until payments are configured', async () => {
    const { send } = setup(false);
    expect((await send(body())).status).toBe(503);
  });
});

describe('the transfer note', () => {
  it('is found inside whatever the bank wraps around it', () => {
    expect(orderCodeIn('MBVCB.123 scnk7q2mx chuyen tien')).toBe('K7Q2MX');
    expect(orderCodeIn('tien banh')).toBeNull();
  });

  it('is filled into the QR together with the amount', () => {
    const intent = provider.intent({ code: 'K7Q2MX', totalVnd: 116_000 });
    expect(intent.transferNote).toBe('SCNK7Q2MX');
    expect(intent.qrUrl).toBe(
      'https://vietqr.app/img?acc=0123456789&bank=MBBank&amount=116000&des=SCNK7Q2MX&template=compact',
    );
  });
});
