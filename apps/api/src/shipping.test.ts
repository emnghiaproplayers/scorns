import type { Me } from '@scorns/shared/auth';
import { deliveryBoardSchema, myDeliveriesSchema } from '@scorns/shared/shipping';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { Move, ShippingRepository } from './repositories/shipping-repository';
import { createShippingService } from './services/shipping-service';

const NOW = new Date('2026-12-23T08:00:00Z');
const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

type State = {
  orderStatus: string;
  status: 'PENDING' | 'ASSIGNED' | 'ON_THE_WAY' | 'DELIVERED';
  shipper: { id: string; name: string } | null;
  note: string | null;
};

/** One delivery in memory, with the same "only from the status seen" rule as the real updates. */
function setup(initial: Partial<State> = {}) {
  const state: State = {
    orderStatus: 'READY',
    status: 'PENDING',
    shipper: null,
    note: null,
    ...initial,
  };
  const shippers = [
    { id: 'ship1', name: 'Tí' },
    { id: 'ship2', name: 'Tèo' },
  ];
  const savedZones: unknown[] = [];
  const row = () => ({
    orderId: 'o1',
    status: state.status,
    shipper: state.shipper,
    addressText: '12 Bạch Đằng, Phường Hải Châu, Đà Nẵng',
    lat: 16.06,
    lng: 108.22,
    distanceKm: 2.8,
    contactName: 'Lan',
    contactPhone: '+84901234567',
    note: null,
    deliveredNote: state.note,
    order: {
      code: 'AAAAAA',
      status: state.orderStatus,
      totalVnd: 131_000,
      requestedAt: null,
      items: [
        {
          productName: { vi: 'Croissant matcha', en: 'Matcha croissant' },
          quantity: 2,
          batch: { scheduledOutAt: NOW },
        },
      ],
    },
  });
  const repository = {
    defaultBranchId: async () => 'b1',
    board: async () => [row()],
    mine: async (id: string) => (state.shipper?.id === id ? [row()] : []),
    byCode: async (code: string) => (code === 'AAAAAA' ? row() : null),
    shippers: async () => shippers,
    zones: async () => [{ fromKm: 0, toKm: 3, feeVnd: 15_000 }],
    replaceZones: async (_branch: string, zones: unknown) => {
      savedZones.push(zones);
    },
    assign: async (_code: string, shipperId: string) => {
      const open = ['PAID', 'PREPARING', 'READY'].includes(state.orderStatus);
      if (!open || !['PENDING', 'ASSIGNED'].includes(state.status)) return false;
      state.status = 'ASSIGNED';
      state.shipper = shippers.find((s) => s.id === shipperId) ?? null;
      return true;
    },
    move: async (_code: string, id: string, step: Move, note: string | null) => {
      if (state.orderStatus !== step.order.from || state.status !== step.delivery.from) return null;
      if (state.shipper?.id !== id) return null;
      state.orderStatus = step.order.to;
      state.status = step.delivery.to;
      state.note = note;
      return 'o1';
    },
  } as unknown as ShippingRepository;

  const changes: string[] = [];
  const app = createApp({
    currentUser: async (headers) => {
      const role = headers.get('x-test-role') as Me['role'] | null;
      if (!role) return null;
      return {
        id: headers.get('x-test-user') ?? role,
        name: role,
        email: 'x@scorns.local',
        image: null,
        phoneNumber: null,
        role,
        locale: 'vi',
        branchId: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      };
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
    orders: { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable },
    shipping: createShippingService(repository, () => NOW, {
      watchToken: () => 'token',
      notify: (_id, status) => changes.push(status),
    }),
    createShipper: async (_actor, input) => ({ id: 'new', name: input.name }),
  });
  const send = (
    path: string,
    role: Me['role'] | null,
    method = 'GET',
    payload?: unknown,
    user?: string,
  ) =>
    app.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(role ? { 'x-test-role': role } : {}),
        ...(user ? { 'x-test-user': user } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
  return { send, state, changes, savedZones };
}

const assign = { shipperId: 'ship1' };
const ACT = '/shipper/deliveries/AAAAAA/action';

describe('who may do what with deliveries', () => {
  it('lets the counter hand them out, and nobody else', async () => {
    const { send } = setup();
    expect((await send('/admin/delivery', null)).status).toBe(401);
    for (const role of ['CUSTOMER', 'BAKER', 'SHIPPER'] as const) {
      expect((await send('/admin/delivery', role)).status).toBe(403);
      const response = await send('/admin/delivery/AAAAAA/assign', role, 'POST', assign);
      expect(response.status).toBe(403);
    }
    const board = await send('/admin/delivery', 'COUNTER_STAFF');
    expect(deliveryBoardSchema.parse(await board.json()).shippers).toHaveLength(2);
  });

  it('keeps prices and shipper accounts for the admin', async () => {
    const { send, savedZones } = setup();
    const zones = { zones: [{ toKm: 5, feeVnd: 20_000 }] };
    const person = { name: 'Bo', email: 'bo@scorns.local', password: 'a-long-password' };
    expect((await send('/admin/delivery/zones', 'COUNTER_STAFF', 'PUT', zones)).status).toBe(403);
    expect((await send('/admin/shippers', 'COUNTER_STAFF', 'POST', person)).status).toBe(403);
    expect((await send('/admin/delivery/zones', 'ADMIN', 'PUT', zones)).status).toBe(200);
    expect((await send('/admin/shippers', 'ADMIN', 'POST', person)).status).toBe(201);
    expect(savedZones).toEqual([[{ fromKm: 0, toKm: 5, feeVnd: 20_000 }]]);
  });

  it('refuses rings that do not grow', async () => {
    const { send, savedZones } = setup();
    const bad = {
      zones: [
        { toKm: 5, feeVnd: 1 },
        { toKm: 4, feeVnd: 2 },
      ],
    };
    expect((await send('/admin/delivery/zones', 'ADMIN', 'PUT', bad)).status).toBe(400);
    expect(savedZones).toHaveLength(0);
  });
});

describe('carrying an order', () => {
  it('goes assigned, picked up, delivered, and tells everyone each time', async () => {
    const { send, state, changes } = setup();
    const given = await send('/admin/delivery/aaaaaa/assign', 'COUNTER_STAFF', 'POST', assign);
    expect(given.status).toBe(200);
    const mine = await send('/shipper/deliveries', 'SHIPPER', 'GET', undefined, 'ship1');
    expect(myDeliveriesSchema.parse(await mine.json()).items).toHaveLength(1);

    const pickUp = { action: 'PICK_UP' };
    expect((await send(ACT, 'SHIPPER', 'POST', pickUp, 'ship1')).status).toBe(200);
    expect(state.orderStatus).toBe('OUT_FOR_DELIVERY');
    const done = { action: 'DELIVER', note: 'Gửi bảo vệ' };
    expect((await send(ACT, 'SHIPPER', 'POST', done, 'ship1')).status).toBe(200);
    expect(state).toMatchObject({
      orderStatus: 'DELIVERED',
      status: 'DELIVERED',
      note: 'Gửi bảo vệ',
    });
    expect(changes).toEqual(['READY', 'OUT_FOR_DELIVERY', 'DELIVERED']);
  });

  it("hides another shipper's delivery", async () => {
    const { send, state } = setup({ status: 'ASSIGNED', shipper: { id: 'ship1', name: 'Tí' } });
    const look = await send('/shipper/deliveries/AAAAAA', 'SHIPPER', 'GET', undefined, 'ship2');
    expect(look.status).toBe(404);
    expect((await send(ACT, 'SHIPPER', 'POST', { action: 'PICK_UP' }, 'ship2')).status).toBe(404);
    expect(state.orderStatus).toBe('READY');
  });

  it('cannot be picked up before the kitchen says ready, nor delivered twice', async () => {
    const early = setup({
      orderStatus: 'PREPARING',
      status: 'ASSIGNED',
      shipper: { id: 'ship1', name: 'Tí' },
    });
    const pickUp = { action: 'PICK_UP' };
    expect((await early.send(ACT, 'SHIPPER', 'POST', pickUp, 'ship1')).status).toBe(409);
    const over = setup({
      orderStatus: 'DELIVERED',
      status: 'DELIVERED',
      shipper: { id: 'ship1', name: 'Tí' },
    });
    const deliver = { action: 'DELIVER' };
    expect((await over.send(ACT, 'SHIPPER', 'POST', deliver, 'ship1')).status).toBe(409);
  });

  it('cannot change shipper once the food left', async () => {
    const { send } = setup({ orderStatus: 'OUT_FOR_DELIVERY', status: 'ON_THE_WAY' });
    const response = await send('/admin/delivery/AAAAAA/assign', 'ADMIN', 'POST', assign);
    expect(response.status).toBe(409);
  });
});
