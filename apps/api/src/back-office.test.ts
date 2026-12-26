import type { Me } from '@scorns/shared/auth';
import { staffListSchema, staffMemberSchema } from '@scorns/shared/staff';
import type { StoreSettings } from '@scorns/shared/store';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { StaffRepository, StaffRow } from './repositories/staff-repository';
import type { StoreRepository } from './repositories/store-repository';
import { createStaffService } from './services/staff-service';
import { createStoreService } from './services/store-service';

const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

/** The admin's staff and settings pages over rows kept in memory, with the real rules. */
function setup() {
  const people: StaffRow[] = [
    { id: 'ADMIN', name: 'An', email: 'an@scorns.local', role: 'ADMIN', banned: false },
    { id: 'b1', name: 'Bình', email: 'binh@scorns.local', role: 'BAKER', banned: null },
  ];
  let settings: StoreSettings = {
    openingHours: { open: '06:30', close: '20:00' },
    holdMinutes: 10,
    pickupGraceMinutes: 30,
  };
  const staffRepository: StaffRepository = {
    list: async (window) => ({
      rows: window ? people.slice(window.skip, window.skip + window.take) : people,
      total: people.length,
    }),
    update: async (actorId, id, change, check) => {
      const row = people.find((person) => person.id === id);
      if (!row) return { problem: 'NOT_FOUND' };
      const problem = check({
        actorId,
        target: { id, role: row.role, locked: row.banned === true },
        change,
        activeAdmins: people.filter((p) => p.role === 'ADMIN' && !p.banned).length,
      });
      if (problem) return { problem };
      row.role = change.role ?? row.role;
      row.banned = change.locked ?? row.banned;
      return { row };
    },
  };
  const storeRepository = {
    defaultBranchId: async () => 'b1',
    read: async () => settings,
    save: async (_branch: string, input: StoreSettings) => {
      settings = input;
    },
  } as unknown as StoreRepository;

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
    store: createStoreService(storeRepository),
    staff: createStaffService(staffRepository, async () => ({ id: 'new' })),
  });

  const call = (path: string, role?: Me['role'], init?: RequestInit) =>
    app.request(path, {
      ...init,
      headers: { 'content-type': 'application/json', ...(role ? { 'x-test-role': role } : {}) },
    });
  return { call };
}

const patch = (body: unknown) => ({ method: 'PATCH', body: JSON.stringify(body) });

describe('staff accounts', () => {
  it('are for the admin only', async () => {
    const { call } = setup();
    expect((await call('/admin/staff')).status).toBe(401);
    for (const role of ['COUNTER_STAFF', 'BAKER', 'SHIPPER', 'CUSTOMER'] as const) {
      expect((await call('/admin/staff', role)).status, role).toBe(403);
      expect((await call('/admin/staff/b1', role, patch({ locked: true }))).status).toBe(403);
    }
  });

  it('come one page at a time', async () => {
    const { call } = setup();
    const response = await call('/admin/staff?page=2&pageSize=1', 'ADMIN');
    const list = staffListSchema.parse(await response.json());
    expect(list).toMatchObject({ total: 2, items: [{ id: 'b1', locked: false }] });
  });

  it('can be locked and given another role', async () => {
    const { call } = setup();
    const response = await call(
      '/admin/staff/b1',
      'ADMIN',
      patch({ role: 'COUNTER_STAFF', locked: true }),
    );
    expect(staffMemberSchema.parse(await response.json())).toMatchObject({
      role: 'COUNTER_STAFF',
      locked: true,
    });
  });

  it('never include the caller locking themselves', async () => {
    const { call } = setup();
    const response = await call('/admin/staff/ADMIN', 'ADMIN', patch({ locked: true }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: 'SELF_CHANGE' } });
  });

  it('refuse a customer role and a short password', async () => {
    const { call } = setup();
    expect((await call('/admin/staff/b1', 'ADMIN', patch({ role: 'CUSTOMER' }))).status).toBe(400);
    const short = await call('/admin/staff', 'ADMIN', {
      method: 'POST',
      body: JSON.stringify({
        name: 'C',
        email: 'c@scorns.local',
        password: 'short',
        role: 'BAKER',
      }),
    });
    expect(short.status).toBe(400);
  });
});

describe('store settings', () => {
  const next = {
    openingHours: { open: '07:00', close: '21:00' },
    holdMinutes: 15,
    pickupGraceMinutes: 45,
  };
  const put = (body: unknown) => ({ method: 'PUT', body: JSON.stringify(body) });

  it('are read by anyone and written by the admin', async () => {
    const { call } = setup();
    expect((await call('/store')).status).toBe(200);
    expect((await call('/admin/settings', 'BAKER', put(next))).status).toBe(403);
    expect((await call('/admin/settings', 'ADMIN', put(next))).status).toBe(200);
    expect(await (await call('/store')).json()).toEqual(next);
  });

  it('refuse values out of range and a closing time before opening', async () => {
    const { call } = setup();
    for (const bad of [
      { ...next, holdMinutes: 2 },
      { ...next, pickupGraceMinutes: 500 },
      { ...next, openingHours: { open: '20:00', close: '07:00' } },
    ]) {
      expect((await call('/admin/settings', 'ADMIN', put(bad))).status).toBe(400);
    }
  });
});
