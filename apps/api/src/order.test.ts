import type { Me } from '@scorns/shared/auth';
import { orderListSchema, orderSchema } from '@scorns/shared/orders';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { NewOrder, OrderRepository } from './repositories/order-repository';
import { createHoldSweep, createOrderService, type OrderExtras } from './services/order-service';
import { AppError } from './utils/errors';

const NOW = new Date('2026-12-16T07:40:00Z');
const text = { vi: 'Croissant matcha', en: 'Matcha croissant' };

type Batch = {
  id: string;
  quantity: number;
  reservedQty: number;
  soldQty: number;
  status: 'PLANNED' | 'BAKING' | 'OUT' | 'SOLD_OUT' | 'CANCELLED';
  publicReserveFrom: Date;
  earlyReserveFrom: Date;
};

type StoredOrder = {
  id: string;
  code: string;
  userId: string;
  status: 'PENDING_PAYMENT' | 'PAID' | 'EXPIRED';
  items: { bakeBatchId: string; quantity: number }[];
  subtotalVnd: number;
  shippingVnd: number;
  discountVnd: number;
  totalVnd: number;
  holdExpiresAt: Date;
  createdAt: Date;
  fulfillment: 'PICKUP' | 'DELIVERY';
  requestedAt: Date | null;
  delivery: NewOrder['delivery'];
};

/**
 * An in-memory stand-in that follows the same rule as the real conditional UPDATE: check and take the
 * portions in one step with nothing awaited in between. It proves the service logic; the real
 * database is exercised by `pnpm test:concurrency`.
 */
function fakeRepository(batches: Batch[]) {
  const orders: StoredOrder[] = [];
  const vouchers = [
    { code: 'VSMALL', userId: 'mai', valueVnd: 20_000, used: false },
    { code: 'VBIG', userId: 'mai', valueVnd: 500_000, used: false },
  ];
  const byId = new Map(batches.map((batch) => [batch.id, batch]));
  const repository = {
    expireDue: async (at: Date) => {
      const expired: string[] = [];
      for (const order of orders) {
        if (order.status !== 'PENDING_PAYMENT' || order.holdExpiresAt > at) continue;
        order.status = 'EXPIRED';
        for (const item of order.items) {
          const batch = byId.get(item.bakeBatchId);
          if (batch) batch.reservedQty -= item.quantity;
        }
        expired.push(order.id);
      }
      return expired;
    },
    create: async (input: NewOrder) => {
      const taken: { batch: Batch; quantity: number }[] = [];
      try {
        const priced: { unitPriceVnd: number; quantity: number; bakeBatchId: string }[] = [];
        for (const line of input.lines) {
          const batch = byId.get(line.bakeBatchId);
          if (!batch) throw new AppError('NOT_FOUND', 404, 'Batch not found');
          if (batch.status === 'CANCELLED') throw new AppError('BATCH_CLOSED', 409, 'closed');
          const opensAt = input.earlyAccess ? batch.earlyReserveFrom : batch.publicReserveFrom;
          const free = batch.quantity - batch.reservedQty - batch.soldQty;
          if (batch.status === 'SOLD_OUT' || opensAt > input.now || free < line.quantity) {
            throw new AppError(
              opensAt > input.now && batch.status !== 'SOLD_OUT' ? 'RESERVE_NOT_OPEN' : 'SOLD_OUT',
              409,
              'no',
            );
          }
          batch.reservedQty += line.quantity;
          taken.push({ batch, quantity: line.quantity });
          priced.push({ unitPriceVnd: 58_000, quantity: line.quantity, bakeBatchId: batch.id });
        }
        input.checkRequestedAt(new Date('2026-12-16T08:30:00Z'));
        const voucher = input.voucherCode
          ? vouchers.find(
              (v) => v.code === input.voucherCode && v.userId === input.userId && !v.used,
            )
          : undefined;
        if (input.voucherCode && !voucher) {
          throw new AppError('VOUCHER_UNAVAILABLE', 409, 'no');
        }
        if (voucher) voucher.used = true;
        const order: StoredOrder = {
          id: `o${orders.length + 1}`,
          code: input.code,
          userId: input.userId,
          status: 'PENDING_PAYMENT',
          items: priced.map((item) => ({
            bakeBatchId: item.bakeBatchId,
            quantity: item.quantity,
            unitPriceVnd: item.unitPriceVnd,
            productName: text,
            product: { slug: 'matcha-croissant' },
            batch: { scheduledOutAt: new Date('2026-12-16T08:30:00Z') },
          })),
          ...input.totals(priced, voucher?.valueVnd ?? 0),
          holdExpiresAt: input.holdExpiresAt,
          createdAt: input.now,
          fulfillment: input.delivery ? 'DELIVERY' : 'PICKUP',
          requestedAt: input.requestedAt,
          delivery: input.delivery,
        };
        orders.push(order);
        return order;
      } catch (error) {
        // The real transaction rolls back; so does the fake.
        for (const { batch, quantity } of taken) batch.reservedQty -= quantity;
        throw error;
      }
    },
    vouchers: async (userId: string) =>
      vouchers
        .filter((v) => v.userId === userId && !v.used)
        .map((v) => ({ ...v, expiresAt: new Date('2027-01-01T00:00:00Z') })),
    forUser: async (userId: string, id: string) =>
      orders.find((order) => order.id === id && order.userId === userId) ?? null,
    listForUser: async (userId: string, window: { code?: string; skip: number; take: number }) => {
      const mine = orders.filter(
        (order) => order.userId === userId && (!window.code || order.code === window.code),
      );
      return { rows: mine.slice(window.skip, window.skip + window.take), total: mine.length };
    },
  } as unknown as OrderRepository;
  return { repository, orders };
}

const open = (id: string, quantity = 5): Batch => ({
  id,
  quantity,
  reservedQty: 0,
  soldQty: 0,
  status: 'BAKING',
  publicReserveFrom: new Date('2026-12-16T07:30:00Z'),
  earlyReserveFrom: new Date('2026-12-16T07:20:00Z'),
});

const person = (id: string): Me => ({
  id,
  name: id,
  email: `${id}@scorns.local`,
  image: null,
  phoneNumber: null,
  role: 'CUSTOMER',
  locale: 'vi',
  branchId: null,
  createdAt: '2026-12-01T00:00:00.000Z',
});

const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

let codeCounter = 0;
function setup(
  batches: Batch[],
  clock: () => Date = () => NOW,
  jobSecret?: string,
  quoteDelivery?: OrderExtras['quoteDelivery'],
) {
  const { repository, orders } = fakeRepository(batches);
  const expiredIds: string[] = [];
  const service = createOrderService(repository, clock, () => `CODE${++codeCounter}`, {
    payment: () => null,
    watchToken: () => null,
    onExpired: (id) => expiredIds.push(id),
    quoteDelivery,
  });
  const app = createApp({
    currentUser: async (headers) => {
      const id = headers.get('x-test-user');
      return id ? person(id) : null;
    },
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
    orders: service,
    jobs: {
      secret: jobSecret,
      sweepHolds: createHoldSweep(repository, clock, (id) => expiredIds.push(id)),
    },
  });
  const send = (
    path: string,
    user: string | null,
    method = 'GET',
    payload?: unknown,
    authorization?: string,
  ) =>
    app.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(user ? { 'x-test-user': user } : {}),
        ...(authorization ? { authorization } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
  return { send, batches, stored: orders, expiredIds };
}

const want = (bakeBatchId: string, quantity: number) => ({ items: [{ bakeBatchId, quantity }] });

describe('POST /orders', () => {
  it('needs a signed-in customer', async () => {
    const { send } = setup([open('b1')]);
    expect((await send('/orders', null, 'POST', want('b1', 1))).status).toBe(401);
  });

  it('holds the portions and prices them from the server', async () => {
    const { send, batches } = setup([open('b1')]);
    const response = await send('/orders', 'ann', 'POST', want('b1', 2));
    expect(response.status).toBe(201);
    const order = orderSchema.parse(await response.json());
    expect(order).toMatchObject({
      status: 'PENDING_PAYMENT',
      subtotalVnd: 116_000,
      totalVnd: 116_000,
    });
    expect(order.items[0]).toMatchObject({ quantity: 2, unitPriceVnd: 58_000 });
    // Ten minutes to pay.
    expect(order.holdExpiresAt).toBe('2026-12-16T07:50:00.000Z');
    expect(batches[0]?.reservedQty).toBe(2);
  });

  it('adds up the same batch asked for twice and enforces the per-batch limit', async () => {
    const { send, batches } = setup([open('b1', 10)]);
    const twice = {
      items: [
        { bakeBatchId: 'b1', quantity: 2 },
        { bakeBatchId: 'b1', quantity: 2 },
      ],
    };
    const response = await send('/orders', 'ann', 'POST', twice);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'LIMIT_EXCEEDED' } });
    expect(batches[0]?.reservedQty).toBe(0);
  });

  it('rejects bad input', async () => {
    const { send } = setup([open('b1')]);
    expect((await send('/orders', 'ann', 'POST', { items: [] })).status).toBe(400);
    expect((await send('/orders', 'ann', 'POST', want('b1', 0))).status).toBe(400);
  });

  it('says 404 for a batch that does not exist', async () => {
    const { send } = setup([open('b1')]);
    expect((await send('/orders', 'ann', 'POST', want('nope', 1))).status).toBe(404);
  });

  it('refuses before holding opens and after the batch is closed', async () => {
    const early = { ...open('b1'), publicReserveFrom: new Date('2026-12-16T08:00:00Z') };
    const cancelled: Batch = { ...open('b2'), status: 'CANCELLED' };
    const { send } = setup([early, cancelled]);
    const notYet = await send('/orders', 'ann', 'POST', want('b1', 1));
    expect(notYet.status).toBe(409);
    expect(await notYet.json()).toMatchObject({ error: { code: 'RESERVE_NOT_OPEN' } });
    const closed = await send('/orders', 'ann', 'POST', want('b2', 1));
    expect(await closed.json()).toMatchObject({ error: { code: 'BATCH_CLOSED' } });
  });

  it('holds nothing at all when one of the batches is sold out', async () => {
    const { send, batches } = setup([open('b1'), open('b2', 1)]);
    // Only 1 portion left in b2, and 3 are wanted: the whole order fails and b1 is untouched.
    const response = await send('/orders', 'ann', 'POST', {
      items: [
        { bakeBatchId: 'b1', quantity: 2 },
        { bakeBatchId: 'b2', quantity: 3 },
      ],
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'SOLD_OUT' } });
    expect(batches.map((batch) => batch.reservedQty)).toEqual([0, 0]);
  });

  it('gives exactly the free portions to 20 customers asking at once', async () => {
    const { send, batches } = setup([open('b1', 5)]);
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        send('/orders', `user${index}`, 'POST', want('b1', 1)),
      ),
    );
    const statuses = results.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 409)).toHaveLength(15);
    expect(batches[0]?.reservedQty).toBe(5);
  });
});

describe('reading orders', () => {
  it('shows a customer only their own orders', async () => {
    const { send } = setup([open('b1', 10)]);
    const mine = orderSchema.parse(
      await (await send('/orders', 'ann', 'POST', want('b1', 1))).json(),
    );
    await send('/orders', 'bob', 'POST', want('b1', 1));

    expect((await send(`/orders/${mine.id}`, 'ann')).status).toBe(200);
    // Somebody else's order looks like it does not exist.
    expect((await send(`/orders/${mine.id}`, 'bob')).status).toBe(404);
    expect((await send(`/orders/${mine.id}`, null)).status).toBe(401);

    const list = orderListSchema.parse(await (await send('/orders', 'ann')).json());
    expect(list.items.map((order) => order.id)).toEqual([mine.id]);
  });
});

describe('paying with a voucher', () => {
  const withVoucher = (voucherCode: string) => ({ ...want('b1', 1), voucherCode });

  it('lists my usable vouchers, only mine', async () => {
    const { send } = setup([open('b1')]);
    expect((await send('/vouchers', null)).status).toBe(401);
    const mine = (await (await send('/vouchers', 'mai')).json()) as { items: { code: string }[] };
    expect(mine.items.map((voucher) => voucher.code)).toEqual(['VSMALL', 'VBIG']);
    expect(await (await send('/vouchers', 'ann')).json()).toEqual({ items: [] });
  });

  it('takes the voucher off the price', async () => {
    const { send } = setup([open('b1')]);
    const response = await send('/orders', 'mai', 'POST', withVoucher('VSMALL'));
    expect(orderSchema.parse(await response.json())).toMatchObject({
      subtotalVnd: 58_000,
      discountVnd: 20_000,
      totalVnd: 38_000,
    });
  });

  it('never goes below zero when the voucher is worth more', async () => {
    const { send } = setup([open('b1')]);
    const response = await send('/orders', 'mai', 'POST', withVoucher('VBIG'));
    expect(orderSchema.parse(await response.json())).toMatchObject({
      discountVnd: 58_000,
      totalVnd: 0,
    });
  });

  it('refuses a voucher that is someone else’s or already used, and holds nothing', async () => {
    const { send, batches } = setup([open('b1')]);
    const theirs = await send('/orders', 'ann', 'POST', withVoucher('VSMALL'));
    expect(theirs.status).toBe(409);
    expect(await theirs.json()).toMatchObject({ error: { code: 'VOUCHER_UNAVAILABLE' } });
    expect(batches[0]?.reservedQty).toBe(0);

    await send('/orders', 'mai', 'POST', withVoucher('VSMALL'));
    expect((await send('/orders', 'mai', 'POST', withVoucher('VSMALL'))).status).toBe(409);
    expect(batches[0]?.reservedQty).toBe(1);
  });
});

describe('hold expiry', () => {
  const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

  it('gives the portions back once the ten minutes are over, and not before', async () => {
    let at = NOW;
    const { send, batches, stored } = setup([open('b1', 5)], () => at);
    const order = orderSchema.parse(
      await (await send('/orders', 'ann', 'POST', want('b1', 2))).json(),
    );
    expect(batches[0]?.reservedQty).toBe(2);

    at = later(9);
    await send(`/orders/${order.id}`, 'ann');
    expect(stored[0]?.status).toBe('PENDING_PAYMENT');
    expect(batches[0]?.reservedQty).toBe(2);

    at = later(10);
    const seen = orderSchema.parse(await (await send(`/orders/${order.id}`, 'ann')).json());
    expect(seen.status).toBe('EXPIRED');
    expect(batches[0]?.reservedQty).toBe(0);
  });

  it('lets the next customer take a portion an abandoned order was holding', async () => {
    let at = NOW;
    const { send, batches } = setup([open('b1', 1)], () => at);
    expect((await send('/orders', 'ann', 'POST', want('b1', 1))).status).toBe(201);
    expect((await send('/orders', 'bob', 'POST', want('b1', 1))).status).toBe(409);

    at = later(11);
    expect((await send('/orders', 'bob', 'POST', want('b1', 1))).status).toBe(201);
    expect(batches[0]?.reservedQty).toBe(1);
  });

  it('never touches a paid order and never gives portions back twice', async () => {
    let at = NOW;
    const { send, batches, stored } = setup([open('b1', 5)], () => at, 'job-secret-123456');
    await send('/orders', 'ann', 'POST', want('b1', 2));
    await send('/orders', 'bob', 'POST', want('b1', 1));
    if (stored[0]) stored[0].status = 'PAID'; // ann paid in time

    at = later(30);
    const sweep = () =>
      send('/internal/jobs/sweep', null, 'POST', undefined, 'Bearer job-secret-123456');
    await sweep();
    await sweep();
    expect(stored.map((order) => order.status)).toEqual(['PAID', 'EXPIRED']);
    expect(batches[0]?.reservedQty).toBe(2);
  });
});

describe('POST /internal/jobs/sweep', () => {
  const secret = 'job-secret-123456';
  const call = (app: ReturnType<typeof setup>, header?: string) =>
    app.send('/internal/jobs/sweep', null, 'POST', undefined, header);

  it('answers 503 when no secret is configured', async () => {
    expect((await call(setup([open('b1')]), 'Bearer anything')).status).toBe(503);
  });

  it('refuses a missing or wrong secret', async () => {
    const app = setup([open('b1')], undefined, secret);
    expect((await call(app)).status).toBe(401);
    expect((await call(app, 'Bearer wrong-secret-0000')).status).toBe(401);
  });

  it('expires the orders that are due and says how many', async () => {
    let at = NOW;
    const app = setup([open('b1', 5)], () => at, secret);
    await app.send('/orders', 'ann', 'POST', want('b1', 1));
    await app.send('/orders', 'bob', 'POST', want('b1', 1));
    at = new Date(NOW.getTime() + 15 * 60_000);
    const response = await call(app, `Bearer ${secret}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ expired: 2 });
    expect(app.batches[0]?.reservedQty).toBe(0);
    expect(app.expiredIds).toHaveLength(2);
  });
});

describe('POST /orders with delivery or a time', () => {
  const address = {
    lat: 16.0611,
    lng: 108.2278,
    street: '12 Bach Dang',
    ward: 'Phường Hải Châu',
    contactName: 'Lan',
    contactPhone: '0901 234 567',
  };
  const near = async () => ({
    distanceKm: 2.8,
    deliverable: true,
    feeVnd: 15_000,
    zone: { fromKm: 0, toKm: 3, feeVnd: 15_000 },
    maxKm: 12,
  });
  const far = async () => ({
    distanceKm: 24.2,
    deliverable: false,
    feeVnd: null,
    zone: null,
    maxKm: 12,
  });
  const order = async (body: object, quote: OrderExtras['quoteDelivery'] = near) => {
    const world = setup([open('b1')], () => NOW, undefined, quote);
    const response = await world.send('/orders', 'u1', 'POST', { ...want('b1', 2), ...body });
    return { response, batches: world.batches };
  };

  it('adds the fee the server works out and saves the address', async () => {
    const { response } = await order({ delivery: { ...address, feeVnd: 0 } });
    expect(response.status).toBe(201);
    expect(orderSchema.parse(await response.json())).toMatchObject({
      fulfillment: 'DELIVERY',
      subtotalVnd: 116_000,
      shippingVnd: 15_000,
      totalVnd: 131_000,
      delivery: {
        addressText: '12 Bach Dang, Phường Hải Châu, Đà Nẵng',
        contactPhone: '+84901234567',
      },
    });
  });

  it('refuses an address too far away and holds nothing', async () => {
    const { response, batches } = await order({ delivery: address }, far);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'OUT_OF_RANGE' } });
    expect(batches[0]?.reservedQty).toBe(0);
  });

  it('refuses a phone number that cannot be called', async () => {
    const { response } = await order({ delivery: { ...address, contactPhone: '12345678' } });
    expect(response.status).toBe(400);
  });

  it('takes a time after the batch is out, and refuses one before it or on another day', async () => {
    const ok = await order({ requestedAt: '2026-12-16T11:00:00.000Z' });
    expect(ok.response.status).toBe(201);
    for (const requestedAt of ['2026-12-16T08:00:00.000Z', '2026-12-17T11:00:00.000Z']) {
      const { response, batches } = await order({ requestedAt });
      expect(response.status).toBe(400);
      expect(batches[0]?.reservedQty).toBe(0);
    }
  });
});
