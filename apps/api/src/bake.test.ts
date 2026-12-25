import { availableQty } from '@scorns/domain/bake-batch';
import type { Me } from '@scorns/shared/auth';
import { bakeBatchListSchema, bakeBatchSchema, productDetailSchema } from '@scorns/shared/bakes';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { BakeRepository } from './repositories/bake-repository';
import type { CatalogRepository } from './repositories/catalog-repository';
import { createBakeService } from './services/bake-service';
import { createCatalogService } from './services/catalog-service';

const text = { vi: 'Croissant bơ', en: 'Butter croissant' };
// 2026-12-16 10:00 in Vietnam, so "today" is 16 December there.
const NOW = new Date('2026-12-16T03:00:00Z');

type Row = {
  id: string;
  branchId: string;
  productId: string;
  quantity: number;
  reservedQty: number;
  soldQty: number;
  status: 'PLANNED' | 'BAKING' | 'OUT' | 'SOLD_OUT' | 'CANCELLED';
  scheduledOutAt: Date;
  outAt: Date | null;
  earlyReserveFrom: Date;
  publicReserveFrom: Date;
  product: { slug: string; name: typeof text; bakeMinutes: number | null };
};

// An in-memory stand-in for the database that applies the same rules as the conditional UPDATEs.
function fakeRepository(held = { reservedQty: 0, soldQty: 0 }) {
  const rows = new Map<string, Row>();
  const repository = {
    defaultBranchId: async () => 'branch-1',
    product: async (id: string) =>
      id === 'p1'
        ? { reservable: true, bakeMinutes: 20 }
        : id === 'plain'
          ? { reservable: false, bakeMinutes: null }
          : null,
    between: async (_branch: string, from: Date, to: Date) =>
      [...rows.values()].filter((r) => r.scheduledOutAt >= from && r.scheduledOutAt < to),
    batch: async (id: string) => rows.get(id) ?? null,
    create: async (
      data: Omit<Row, 'id' | 'reservedQty' | 'soldQty' | 'status' | 'outAt' | 'product'>,
    ) => {
      const row: Row = {
        ...data,
        id: `b${rows.size + 1}`,
        ...held,
        status: 'PLANNED',
        outAt: null,
        product: { slug: 'butter-croissant', name: text, bakeMinutes: 20 },
      };
      rows.set(row.id, row);
      return row;
    },
    onSaleForProduct: async () =>
      [...rows.values()].filter((r) => ['PLANNED', 'BAKING', 'OUT'].includes(r.status)),
    edit: async (id: string, edit: Partial<Row>) => {
      const row = rows.get(id);
      if (!row || !['PLANNED', 'BAKING'].includes(row.status)) return null;
      if (edit.quantity !== undefined && row.reservedQty + row.soldQty > edit.quantity) return null;
      Object.assign(row, edit);
      return row;
    },
    changeStatus: async (id: string, from: Row['status'], to: Row['status'], outAt?: Date) => {
      const row = rows.get(id);
      if (!row || row.status !== from) return false;
      row.status = to;
      if (outAt) row.outAt = outAt;
      return true;
    },
  } as unknown as BakeRepository;
  return repository;
}

const person = (role: Me['role']): Me => ({
  id: `user-${role}`,
  name: role,
  email: `${role.toLowerCase()}@scorns.local`,
  image: null,
  phoneNumber: null,
  role,
  locale: 'vi',
  branchId: null,
  createdAt: '2026-12-01T00:00:00.000Z',
});

const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

function setup(held?: { reservedQty: number; soldQty: number }) {
  const repository = fakeRepository(held);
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
    adminBakes: createBakeService(repository, () => NOW),
    adminOrders: { list: unavailable, get: unavailable, act: unavailable },
    orders: { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable },
  });
  const send = (path: string, method: string, role?: Me['role'], body?: unknown) =>
    app.request(path, {
      method,
      headers: { 'content-type': 'application/json', ...(role ? { 'x-test-role': role } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { send, repository };
}

const input = { productId: 'p1', quantity: 12, scheduledOutAt: '2026-12-16T08:30:00.000Z' };

describe('admin bakes access', () => {
  it('is for bakers and the admin only', async () => {
    const { send } = setup();
    expect((await send('/admin/bakes', 'GET')).status).toBe(401);
    for (const role of ['CUSTOMER', 'COUNTER_STAFF', 'SHIPPER'] as const) {
      expect((await send('/admin/bakes', 'GET', role)).status).toBe(403);
      expect((await send('/admin/bakes', 'POST', role, input)).status).toBe(403);
      expect((await send('/admin/bakes/b1/action', 'POST', role, { action: 'START' })).status).toBe(
        403,
      );
    }
    expect((await send('/admin/bakes', 'GET', 'BAKER')).status).toBe(200);
    expect((await send('/admin/bakes', 'GET', 'ADMIN')).status).toBe(200);
  });
});

describe('creating and listing batches', () => {
  it('creates a batch with every portion free and the default reservation windows', async () => {
    const { send } = setup();
    const response = await send('/admin/bakes', 'POST', 'BAKER', input);
    expect(response.status).toBe(201);
    const batch = bakeBatchSchema.parse(await response.json());
    expect(batch).toMatchObject({
      quantity: 12,
      available: 12,
      status: 'PLANNED',
      productSlug: 'butter-croissant',
    });
    expect(batch.publicReserveFrom).toBe('2026-12-16T07:30:00.000Z');
    expect(batch.earlyReserveFrom).toBe('2026-12-16T07:20:00.000Z');
  });

  it('rejects bad input and unknown products', async () => {
    const { send } = setup();
    expect((await send('/admin/bakes', 'POST', 'ADMIN', { ...input, quantity: 0 })).status).toBe(
      400,
    );
    expect(
      (await send('/admin/bakes', 'POST', 'ADMIN', { ...input, scheduledOutAt: 'tomorrow' }))
        .status,
    ).toBe(400);
    expect(
      (await send('/admin/bakes', 'POST', 'ADMIN', { ...input, productId: 'nope' })).status,
    ).toBe(404);
  });

  it('refuses a batch for a product customers cannot hold', async () => {
    const { send } = setup();
    const response = await send('/admin/bakes', 'POST', 'BAKER', { ...input, productId: 'plain' });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_RESERVABLE' } });
  });

  it('lists the batches of one Vietnam day', async () => {
    const { send } = setup();
    await send('/admin/bakes', 'POST', 'ADMIN', input);
    await send('/admin/bakes', 'POST', 'ADMIN', {
      ...input,
      scheduledOutAt: '2026-12-17T08:30:00.000Z',
    });
    const today = bakeBatchListSchema.parse(
      await (await send('/admin/bakes', 'GET', 'ADMIN')).json(),
    );
    expect(today.items).toHaveLength(1);
    const other = bakeBatchListSchema.parse(
      await (await send('/admin/bakes?date=2026-12-17', 'GET', 'ADMIN')).json(),
    );
    expect(other.items).toHaveLength(1);
    expect((await send('/admin/bakes?date=2026-99-99', 'GET', 'ADMIN')).status).toBe(400);
  });
});

describe('batch steps', () => {
  it('walks planned, baking, out and records when it left the oven', async () => {
    const { send } = setup();
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    const baking = await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'START' });
    expect(bakeBatchSchema.parse(await baking.json()).status).toBe('BAKING');
    const out = bakeBatchSchema.parse(
      await (await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'OUT' })).json(),
    );
    expect(out.status).toBe('OUT');
    expect(out.outAt).toBe(NOW.toISOString());
  });

  it('refuses a step that is out of order', async () => {
    const { send } = setup();
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    const response = await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'OUT' });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'INVALID_TRANSITION' } });
    expect(
      (await send('/admin/bakes/nope/action', 'POST', 'BAKER', { action: 'START' })).status,
    ).toBe(404);
  });

  it('cannot cancel a batch that is already out', async () => {
    const { send } = setup();
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'START' });
    await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'OUT' });
    expect(
      (await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'CANCEL' })).status,
    ).toBe(409);
  });
});

describe('editing a batch', () => {
  it('changes the quantity and moves the reservation windows with the time', async () => {
    const { send } = setup();
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    const response = await send(`/admin/bakes/${id}`, 'PATCH', 'BAKER', {
      quantity: 20,
      scheduledOutAt: '2026-12-16T09:30:00.000Z',
    });
    const batch = bakeBatchSchema.parse(await response.json());
    expect(batch).toMatchObject({ quantity: 20, available: 20 });
    expect(batch.publicReserveFrom).toBe('2026-12-16T08:30:00.000Z');
  });

  it('will not drop below the portions already held or sold', async () => {
    const { send } = setup({ reservedQty: 3, soldQty: 4 });
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    const response = await send(`/admin/bakes/${id}`, 'PATCH', 'BAKER', { quantity: 6 });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'BELOW_COMMITTED' } });
    expect((await send(`/admin/bakes/${id}`, 'PATCH', 'BAKER', { quantity: 7 })).status).toBe(200);
  });

  it('is locked once the batch is out, and an empty edit is invalid', async () => {
    const { send } = setup();
    const { id } = bakeBatchSchema.parse(
      await (await send('/admin/bakes', 'POST', 'BAKER', input)).json(),
    );
    await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'START' });
    await send(`/admin/bakes/${id}/action`, 'POST', 'BAKER', { action: 'OUT' });
    const response = await send(`/admin/bakes/${id}`, 'PATCH', 'BAKER', { quantity: 30 });
    expect(await response.json()).toMatchObject({ error: { code: 'BATCH_LOCKED' } });
    expect((await send(`/admin/bakes/${id}`, 'PATCH', 'BAKER', {})).status).toBe(400);
  });
});

describe('available portions', () => {
  it('are the total minus held minus sold, never below zero', () => {
    expect(availableQty({ quantity: 12, reservedQty: 5, soldQty: 7 })).toBe(0);
  });
});

describe('batches on the product page', () => {
  it("shows only the free portions of today's batches that are coming or on the shelf", async () => {
    const bakes = fakeRepository({ reservedQty: 2, soldQty: 1 });
    const board = createBakeService(bakes, () => NOW);
    const planned = await board.create(person('BAKER'), input);
    const cancelled = await board.create(person('BAKER'), {
      ...input,
      scheduledOutAt: '2026-12-16T10:30:00.000Z',
    });
    await board.act(person('BAKER'), cancelled.id, 'CANCEL');

    const catalogRepository = {
      product: async () => ({
        id: 'p1',
        categoryId: 'c1',
        slug: 'butter-croissant',
        name: text,
        description: text,
        priceVnd: 45_000,
        allergens: [],
        storageNotes: text,
        isActive: true,
        reservable: true,
        bakeMinutes: 20,
        shelfLifeHours: 24,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: { slug: 'croissant' },
        images: [],
        reheatGuides: [],
      }),
    } as unknown as CatalogRepository;
    const detail = productDetailSchema.parse(
      await createCatalogService(catalogRepository, bakes, () => NOW).findProduct(
        'butter-croissant',
      ),
    );
    expect(detail.batches).toEqual([
      {
        id: planned.id,
        scheduledOutAt: '2026-12-16T08:30:00.000Z',
        publicReserveFrom: '2026-12-16T07:30:00.000Z',
        status: 'PLANNED',
        available: 9,
      },
    ]);
    expect(JSON.stringify(detail.batches)).not.toContain('reservedQty');
  });
});
