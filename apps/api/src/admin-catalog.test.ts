import type { Me } from '@scorns/shared/auth';
import {
  adminProductListSchema,
  adminProductSchema,
  type ProductInput,
} from '@scorns/shared/catalog';
import { describe, expect, it } from 'vitest';
import { createCloudinarySigner } from './adapters/cloudinary-signer';
import { createApp } from './app';
import type { AdminCatalogRepository } from './repositories/admin-catalog-repository';
import { createAdminCatalogService } from './services/admin-catalog-service';

const text = { vi: 'Bánh', en: 'Bake' };
const input: ProductInput = {
  slug: 'butter-croissant',
  categorySlug: 'croissant',
  name: text,
  description: text,
  priceVnd: 30_000,
  allergens: ['GLUTEN', 'DAIRY'],
  storageNotes: text,
  imageUrls: ['https://res.cloudinary.com/demo/image/upload/a.jpg'],
  isActive: true,
  reheat: [{ device: 'OVEN', temperatureC: 160, durationSec: 240, steps: [text] }],
  reservable: false,
  bakeMinutes: null,
  shelfLifeHours: null,
};

const rowFrom = (id: string, data: ProductInput) => ({
  id,
  categoryId: 'c1',
  slug: data.slug,
  name: data.name,
  description: data.description,
  priceVnd: data.priceVnd,
  allergens: data.allergens,
  storageNotes: data.storageNotes,
  isActive: data.isActive,
  reservable: data.reservable,
  bakeMinutes: data.bakeMinutes,
  shelfLifeHours: data.shelfLifeHours,
  createdAt: new Date(),
  updatedAt: new Date(),
  category: { slug: data.categorySlug },
  images: data.imageUrls.map((url) => ({ url })),
  reheatGuides: data.reheat,
});

// An in-memory stand-in for the database: it keeps the rows and records every audit line.
function fakeRepository() {
  const rows = new Map<string, ReturnType<typeof rowFrom>>();
  const audits: { actorId: string; action: string; before: unknown; after: unknown }[] = [];
  const repository = {
    products: async (window?: { skip: number; take: number }) => {
      const all = [...rows.values()];
      const shown = window ? all.slice(window.skip, window.skip + window.take) : all;
      return { rows: shown, total: all.length };
    },
    product: async (id: string) => rows.get(id) ?? null,
    createProduct: async (data: ProductInput) => {
      const row = rowFrom(`p${rows.size + 1}`, data);
      rows.set(row.id, row);
      return row;
    },
    updateProduct: async (
      id: string,
      data: Partial<ProductInput>,
      audit: { actorId: string; entry: { action: string; before: unknown; after: unknown } } | null,
    ) => {
      const current = rows.get(id);
      if (!current) throw new Error('missing');
      const merged = {
        ...current,
        ...data,
        category: { slug: data.categorySlug ?? current.category.slug },
      };
      rows.set(id, merged as typeof current);
      if (audit) audits.push({ actorId: audit.actorId, ...audit.entry });
      return merged as typeof current;
    },
    createCategory: async () => ({ id: 'c2', slug: 'x', name: text, sortOrder: 0 }),
    updateCategory: async () => ({ id: 'c1', slug: 'x', name: text, sortOrder: 1 }),
  } as unknown as AdminCatalogRepository;
  return { repository, audits };
}

const notUsed = async (): Promise<never> => {
  throw new Error('not used in this test');
};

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

function setup() {
  const { repository, audits } = fakeRepository();
  const sign = createCloudinarySigner({ cloudName: 'demo', apiKey: 'k', apiSecret: 's' });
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
    adminCatalog: createAdminCatalogService(repository, sign),
    adminBakes: { list: async () => [], create: notUsed, update: notUsed, act: notUsed },
    adminOrders: { list: notUsed, get: notUsed, act: notUsed },
    orders: { create: notUsed, get: notUsed, list: notUsed, vouchers: notUsed },
  });
  const send = (path: string, method: string, role?: Me['role'], body?: unknown) =>
    app.request(path, {
      method,
      headers: { 'content-type': 'application/json', ...(role ? { 'x-test-role': role } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { send, audits };
}

describe('admin catalogue access', () => {
  it('is for the admin only', async () => {
    const { send } = setup();
    expect((await send('/admin/products', 'GET')).status).toBe(401);
    for (const role of ['CUSTOMER', 'COUNTER_STAFF', 'BAKER', 'SHIPPER'] as const) {
      expect((await send('/admin/products', 'GET', role)).status).toBe(403);
      expect((await send('/admin/products', 'POST', role, input)).status).toBe(403);
      expect((await send('/admin/uploads/sign', 'POST', role)).status).toBe(403);
    }
    expect((await send('/admin/products', 'GET', 'ADMIN')).status).toBe(200);
  });
});

describe('admin products', () => {
  it('creates a product and lists it', async () => {
    const { send } = setup();
    const created = await send('/admin/products', 'POST', 'ADMIN', input);
    expect(created.status).toBe(201);
    const product = adminProductSchema.parse(await created.json());
    expect(product.slug).toBe('butter-croissant');
    expect(product.reheat).toHaveLength(1);
    const list = adminProductListSchema.parse(
      await (await send('/admin/products', 'GET', 'ADMIN')).json(),
    );
    expect(list.items).toHaveLength(1);
  });

  it('rejects input missing a language or with a bad slug', async () => {
    const { send } = setup();
    const noEnglish = { ...input, name: { vi: 'Bánh', en: ' ' } };
    expect((await send('/admin/products', 'POST', 'ADMIN', noEnglish)).status).toBe(400);
    expect(
      (await send('/admin/products', 'POST', 'ADMIN', { ...input, slug: 'Bad Slug' })).status,
    ).toBe(400);
    expect(
      (await send('/admin/products', 'POST', 'ADMIN', { ...input, priceVnd: -1 })).status,
    ).toBe(400);
    expect(
      (
        await send('/admin/products', 'POST', 'ADMIN', {
          ...input,
          imageUrls: ['http://x.test/a.jpg'],
        })
      ).status,
    ).toBe(400);
  });

  it('writes one audit line when the price changes, naming the admin', async () => {
    const { send, audits } = setup();
    const created = adminProductSchema.parse(
      await (await send('/admin/products', 'POST', 'ADMIN', input)).json(),
    );
    const response = await send(`/admin/products/${created.id}`, 'PATCH', 'ADMIN', {
      priceVnd: 35_000,
    });
    expect(response.status).toBe(200);
    expect(audits).toEqual([
      {
        actorId: 'user-ADMIN',
        action: 'PRODUCT_PRICE_CHANGED',
        before: { priceVnd: 30_000 },
        after: { priceVnd: 35_000 },
      },
    ]);
  });

  it('writes no audit line for other edits or an unchanged price', async () => {
    const { send, audits } = setup();
    const created = adminProductSchema.parse(
      await (await send('/admin/products', 'POST', 'ADMIN', input)).json(),
    );
    await send(`/admin/products/${created.id}`, 'PATCH', 'ADMIN', {
      name: { vi: 'Mới', en: 'New' },
    });
    await send(`/admin/products/${created.id}`, 'PATCH', 'ADMIN', { priceVnd: 30_000 });
    expect(audits).toEqual([]);
  });

  it('answers 404 for an unknown product and 400 for an empty update', async () => {
    const { send } = setup();
    expect((await send('/admin/products/nope', 'PATCH', 'ADMIN', { priceVnd: 1 })).status).toBe(
      404,
    );
    expect((await send('/admin/products/nope', 'PATCH', 'ADMIN', {})).status).toBe(400);
  });
});

describe('POST /admin/uploads/sign', () => {
  it('gives the admin signed parameters and no secret', async () => {
    const { send } = setup();
    const response = await send('/admin/uploads/sign', 'POST', 'ADMIN');
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ cloudName: 'demo', apiKey: 'k', folder: 'scorns/products' });
    expect(JSON.stringify(body)).not.toContain('"s"');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
