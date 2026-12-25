import type { Me } from '@scorns/shared/auth';
import { staffOrderDetailSchema, staffOrderListSchema } from '@scorns/shared/orders';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createOrderWatch } from './realtime/order-watch';
import type { AdminOrderRepository } from './repositories/admin-order-repository';
import { createAdminOrderService } from './services/admin-order-service';

const NOW = new Date('2026-12-18T05:00:00Z');
const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

type Status =
  | 'PAID'
  | 'PREPARING'
  | 'READY'
  | 'PICKED_UP'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'PENDING_PAYMENT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';
type StoredOrder = {
  fulfillment?: 'PICKUP' | 'DELIVERY';
  id: string;
  code: string;
  status: Status;
  branchId: string;
  batchId: string;
  quantity: number;
  history: { fromStatus: Status | null; toStatus: Status; actorId: string | null }[];
};
type Batch = { reservedQty: number; soldQty: number };

/** In-memory stand-in with the same rule as the real one: a step only happens from the status seen. */
function fakeRepository(orders: StoredOrder[], batch: Batch) {
  const row = (order: StoredOrder) => ({
    id: order.id,
    code: order.code,
    status: order.status,
    totalVnd: 58_000 * order.quantity,
    createdAt: NOW,
    pickupDeadline: null,
    fulfillment: order.fulfillment ?? 'PICKUP',
    requestedAt: null,
    delivery: null,
    items: [
      {
        bakeBatchId: order.batchId,
        quantity: order.quantity,
        unitPriceVnd: 58_000,
        productName: { vi: 'Croissant matcha', en: 'Matcha croissant' },
        product: { slug: 'matcha-croissant' },
        batch: { scheduledOutAt: NOW },
      },
    ],
    user: { name: 'Ann' },
    userId: 'the-customer',
    history: order.history.map((line) => ({ ...line, createdAt: NOW })),
  });
  return {
    defaultBranchId: async () => 'branch1',
    list: async (branchId: string) =>
      orders.filter((o) => o.branchId === branchId && o.status !== 'PENDING_PAYMENT').map(row),
    byCode: async (code: string) => {
      const found = orders.find((o) => o.code === code);
      return found ? row(found) : null;
    },
    change: async (code: string, from: Status, to: Status, actorId: string) => {
      const order = orders.find((o) => o.code === code && o.status === from);
      if (!order) return false;
      order.status = to;
      if (to === 'PICKED_UP') {
        batch.reservedQty -= order.quantity;
        batch.soldQty += order.quantity;
      }
      if (to === 'NO_SHOW' || to === 'CANCELLED') batch.reservedQty -= order.quantity;
      order.history.push({ fromStatus: from, toStatus: to, actorId });
      return true;
    },
  } as unknown as AdminOrderRepository;
}

const person = (role: Me['role'], id = role): Me => ({
  id,
  name: id,
  email: `${id}@scorns.local`,
  image: null,
  phoneNumber: null,
  role,
  locale: 'vi',
  branchId: null,
  createdAt: '2026-12-01T00:00:00.000Z',
});

const order = (code: string, status: Status): StoredOrder => ({
  id: `id-${code}`,
  code,
  status,
  branchId: 'branch1',
  batchId: 'b1',
  quantity: 2,
  history: [],
});

function setup(orders: StoredOrder[]) {
  const batch: Batch = { reservedQty: 4, soldQty: 0 };
  const changes: [string, string][] = [];
  const watch = createOrderWatch('a-secret-for-the-tests-0123456789');
  const service = createAdminOrderService(
    fakeRepository(orders, batch),
    () => NOW,
    () => watch.signStaff(NOW),
    (orderId, status) => changes.push([orderId, status]),
  );
  const app = createApp({
    currentUser: async (headers) => {
      const role = headers.get('x-test-role') as Me['role'] | null;
      return role ? person(role) : null;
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
    adminOrders: service,
    orders: { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable },
  });
  const send = (path: string, role: Me['role'] | null, method = 'GET', payload?: unknown) =>
    app.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(role ? { 'x-test-role': role } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
  return { send, batch, changes, watch };
}

const act = (action: string) => ({ action });

describe('who may use the order board', () => {
  it('needs a signed-in counter staff member or admin', async () => {
    const { send } = setup([order('AAAAAA', 'PAID')]);
    expect((await send('/admin/orders', null)).status).toBe(401);
    for (const role of ['CUSTOMER', 'BAKER', 'SHIPPER'] as const) {
      expect((await send('/admin/orders', role)).status).toBe(403);
      expect((await send('/admin/orders/AAAAAA', role)).status).toBe(403);
      expect((await send('/admin/orders/AAAAAA/action', role, 'POST', act('PREPARE'))).status).toBe(
        403,
      );
    }
    expect((await send('/admin/orders', 'COUNTER_STAFF')).status).toBe(200);
    expect((await send('/admin/orders', 'ADMIN')).status).toBe(200);
  });

  it('leaves the order alone when a customer tries a step', async () => {
    const orders = [order('AAAAAA', 'PAID')];
    const { send } = setup(orders);
    await send('/admin/orders/AAAAAA/action', 'CUSTOMER', 'POST', act('PREPARE'));
    expect(orders[0]?.status).toBe('PAID');
  });
});

describe('the board', () => {
  it('lists the orders to deal with and a token for the socket', async () => {
    const { send, watch } = setup([
      order('AAAAAA', 'PAID'),
      order('BBBBBB', 'READY'),
      order('CCCCCC', 'PENDING_PAYMENT'),
    ]);
    const body = staffOrderListSchema.parse(
      await (await send('/admin/orders', 'COUNTER_STAFF')).json(),
    );
    expect(body.items.map((o) => o.code)).toEqual(['AAAAAA', 'BBBBBB']);
    expect(body.items[0]).toMatchObject({ customerName: 'Ann', totalVnd: 116_000 });
    expect(body.watchToken && watch.checkStaff(body.watchToken, NOW)).toBe(true);
  });

  it('shows one order with its history, and 404 for an unknown code', async () => {
    const { send } = setup([order('AAAAAA', 'PAID')]);
    const found = staffOrderDetailSchema.parse(
      await (await send('/admin/orders/aaaaaa', 'COUNTER_STAFF')).json(),
    );
    expect(found.code).toBe('AAAAAA');
    expect((await send('/admin/orders/ZZZZZZ', 'COUNTER_STAFF')).status).toBe(404);
  });

  it('says who did each step: the customer, staff, the shipper or the system', async () => {
    const delivered = order('AAAAAA', 'DELIVERED');
    delivered.history = [
      { fromStatus: null, toStatus: 'PENDING_PAYMENT', actorId: 'the-customer' },
      { fromStatus: 'PENDING_PAYMENT', toStatus: 'PAID', actorId: null },
      { fromStatus: 'PAID', toStatus: 'PREPARING', actorId: 'COUNTER_STAFF' },
      { fromStatus: 'OUT_FOR_DELIVERY', toStatus: 'DELIVERED', actorId: 'a-shipper' },
    ];
    const { send } = setup([delivered]);
    const found = staffOrderDetailSchema.parse(
      await (await send('/admin/orders/AAAAAA', 'COUNTER_STAFF')).json(),
    );
    expect(found.history.map((line) => line.actor)).toEqual([
      'CUSTOMER',
      'SYSTEM',
      'STAFF',
      'SHIPPER',
    ]);
  });
});

describe('moving an order along', () => {
  it('goes paid, preparing, ready, handed over, and records who did each step', async () => {
    const orders = [order('AAAAAA', 'PAID')];
    const { send, batch, changes } = setup(orders);
    for (const step of ['PREPARE', 'READY', 'PICKUP']) {
      const response = await send(
        '/admin/orders/AAAAAA/action',
        'COUNTER_STAFF',
        'POST',
        act(step),
      );
      expect(response.status).toBe(200);
    }
    expect(orders[0]?.status).toBe('PICKED_UP');
    expect(orders[0]?.history.map((line) => line.toStatus)).toEqual([
      'PREPARING',
      'READY',
      'PICKED_UP',
    ]);
    expect(orders[0]?.history.every((line) => line.actorId === 'COUNTER_STAFF')).toBe(true);
    // The two held portions became sold.
    expect(batch).toEqual({ reservedQty: 2, soldQty: 2 });
    expect(changes.map(([, status]) => status)).toEqual(['PREPARING', 'READY', 'PICKED_UP']);
  });

  it('refuses a step that skips ahead, and leaves the order and the stock alone', async () => {
    const orders = [order('AAAAAA', 'PAID')];
    const { send, batch, changes } = setup(orders);
    for (const step of ['READY', 'PICKUP', 'NO_SHOW']) {
      const response = await send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', act(step));
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ error: { code: 'INVALID_TRANSITION' } });
    }
    expect(orders[0]?.status).toBe('PAID');
    expect(batch).toEqual({ reservedQty: 4, soldQty: 0 });
    expect(changes).toEqual([]);
  });

  it('refuses an unpaid order and an unknown action', async () => {
    const { send } = setup([order('AAAAAA', 'PENDING_PAYMENT')]);
    expect(
      (await send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', act('PREPARE'))).status,
    ).toBe(409);
    expect(
      (await send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', act('DELIVER'))).status,
    ).toBe(400);
    expect(
      (await send('/admin/orders/ZZZZZZ/action', 'ADMIN', 'POST', act('PREPARE'))).status,
    ).toBe(404);
  });

  it('does not hand over or write off a delivery order at the counter', async () => {
    const { send } = setup([{ ...order('AAAAAA', 'READY'), fulfillment: 'DELIVERY' }]);
    for (const action of ['PICKUP', 'NO_SHOW']) {
      const response = await send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', { action });
      expect(response.status).toBe(409);
    }
  });

  it('gives the portions back on a no-show', async () => {
    const orders = [order('AAAAAA', 'READY')];
    const { send, batch } = setup(orders);
    expect(
      (await send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', act('NO_SHOW'))).status,
    ).toBe(200);
    expect(orders[0]?.status).toBe('NO_SHOW');
    expect(batch).toEqual({ reservedQty: 2, soldQty: 0 });
  });

  it('lets only one of two people who press the same button win', async () => {
    const orders = [order('AAAAAA', 'PAID')];
    const { send } = setup(orders);
    const results = await Promise.all([
      send('/admin/orders/AAAAAA/action', 'COUNTER_STAFF', 'POST', act('PREPARE')),
      send('/admin/orders/AAAAAA/action', 'ADMIN', 'POST', act('PREPARE')),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});

describe('the staff socket token', () => {
  it('works for an hour, then stops, and cannot be forged', () => {
    const watch = createOrderWatch('a-secret-for-the-tests-0123456789');
    const token = watch.signStaff(NOW);
    expect(watch.checkStaff(token, NOW)).toBe(true);
    expect(watch.checkStaff(token, new Date(NOW.getTime() + 59 * 60_000))).toBe(true);
    expect(watch.checkStaff(token, new Date(NOW.getTime() + 61 * 60_000))).toBe(false);
    const [expiry] = token.split('.');
    expect(watch.checkStaff(`${expiry}.forged`, NOW)).toBe(false);
    expect(watch.checkStaff('garbage', NOW)).toBe(false);
    const other = createOrderWatch('another-secret-0123456789012345');
    expect(other.checkStaff(token, NOW)).toBe(false);
  });
});
