import { type Me, meSchema, USER_ROLES } from '@scorns/shared/auth';
import {
  categoryListSchema,
  type ProductQuery,
  productListSchema,
  productSchema,
} from '@scorns/shared/catalog';
import { healthSchema } from '@scorns/shared/health';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { CatalogRepository } from './repositories/catalog-repository';
import { createCatalogService } from './services/catalog-service';

const text = { vi: 'Bánh', en: 'Bake' };
const row = (slug: string) => ({
  id: `id-${slug}`,
  categoryId: 'c1',
  slug,
  name: text,
  description: text,
  priceVnd: 45_000,
  allergens: ['GLUTEN' as const],
  storageNotes: text,
  isActive: true,
  reservable: false,
  bakeMinutes: null,
  shelfLifeHours: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  category: { slug: 'croissant' },
  images: [],
  reheatGuides: [],
});

const rows = ['a-bake', 'b-bake', 'c-bake'].map(row);
// The fake answers with the columns the service reads; Prisma's own types are richer.
const repository = {
  categories: async () => [
    {
      id: 'c1',
      slug: 'croissant',
      name: text,
      sortOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  products: async ({ cursor, exclude, limit }: ProductQuery) =>
    rows
      .filter((r) => !cursor || r.slug > cursor)
      .filter((r) => !r.allergens.some((allergen) => exclude.includes(allergen)))
      .slice(0, limit + 1),
  product: async (slug: string) => rows.find((r) => r.slug === slug) ?? null,
} as unknown as CatalogRepository;

const noBatches = { onSaleForProduct: async () => [] };
const notUsedHere = async (): Promise<never> => {
  throw new Error('not used in this test');
};
const adminCatalog = {
  listProducts: notUsedHere,
  createProduct: notUsedHere,
  updateProduct: notUsedHere,
  createCategory: notUsedHere,
  updateCategory: notUsedHere,
  signImageUpload: () => {
    throw new Error('not used in this test');
  },
};

const adminBakes = {
  list: notUsedHere,
  create: notUsedHere,
  update: notUsedHere,
  act: notUsedHere,
};

const adminOrders = { list: notUsedHere, get: notUsedHere, act: notUsedHere };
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
// A test signs in by naming a role; the real cookie handling is covered in auth.test.ts.
const signedInAs = (role: Me['role']) => ({ headers: { 'x-test-role': role } });

const saved: { id: string; input: unknown }[] = [];
const app = createApp({
  currentUser: async (headers) => {
    const role = USER_ROLES.find((r) => r === headers.get('x-test-role'));
    return role ? person(role) : null;
  },
  updateProfile: async (id, input) => {
    saved.push({ id, input });
  },
  authHandler: async () => new Response('auth'),
  checkDatabase: async () => 'not_configured',
  catalog: createCatalogService(repository, noBatches),
  adminCatalog,
  adminBakes,
  adminOrders,
  orders: { create: notUsedHere, get: notUsedHere, list: notUsedHere, vouchers: notUsedHere },
  webOrigins: ['http://localhost:8081'],
});

describe('GET /health', () => {
  it('returns a payload that matches the shared contract', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    expect(healthSchema.parse(await response.json()).database).toBe('not_configured');
  });

  it('returns the shared error shape for unknown routes', async () => {
    const response = await app.request('/nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });
});

describe('catalog', () => {
  it('lists categories', async () => {
    const body = categoryListSchema.parse(await (await app.request('/categories')).json());
    expect(body.items.map((c) => c.slug)).toEqual(['croissant']);
  });

  it('pages through products with a cursor', async () => {
    const first = productListSchema.parse(await (await app.request('/products?limit=2')).json());
    expect(first.items.map((p) => p.slug)).toEqual(['a-bake', 'b-bake']);
    expect(first.nextCursor).toBe('b-bake');

    const second = productListSchema.parse(
      await (await app.request('/products?limit=2&cursor=b-bake')).json(),
    );
    expect(second.items.map((p) => p.slug)).toEqual(['c-bake']);
    expect(second.nextCursor).toBeNull();
  });

  it('leaves out products that contain an excluded allergen', async () => {
    const free = async (query: string) =>
      productListSchema.parse(await (await app.request(`/products?${query}`)).json()).items;
    expect(await free('exclude=GLUTEN')).toEqual([]);
    expect(await free('exclude=DAIRY,NUTS')).toHaveLength(3);
    expect(await free('exclude=')).toHaveLength(3);
  });

  it('rejects an allergen it does not know', async () => {
    expect((await app.request('/products?exclude=FISH')).status).toBe(400);
  });

  it('returns only public fields', async () => {
    const body = (await (await app.request('/products/a-bake')).json()) as Record<string, unknown>;
    expect(productSchema.parse(body).categorySlug).toBe('croissant');
    // The product page adds today's batches to the public fields; nothing else.
    expect(Object.keys(body).sort()).toEqual(
      [...Object.keys(productSchema.shape), 'batches'].sort(),
    );
  });

  it('rejects a page that is too large', async () => {
    const response = await app.request('/products?limit=51');
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'INVALID_INPUT' } });
  });

  it('answers 404 for an unknown product', async () => {
    const response = await app.request('/products/nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });
});

describe('documentation and CORS', () => {
  it('serves the OpenAPI document and the docs page', async () => {
    const spec = (await (await app.request('/openapi.json')).json()) as { paths: object };
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining(['/health', '/categories', '/products', '/products/{slug}']),
    );
    const docs = await app.request('/docs');
    expect(docs.status).toBe(200);
    expect(docs.headers.get('content-type')).toContain('text/html');
  });

  it('allows only the configured browser origins', async () => {
    const allowed = await app.request('/health', { headers: { Origin: 'http://localhost:8081' } });
    expect(allowed.headers.get('access-control-allow-origin')).toBe('http://localhost:8081');
    const other = await app.request('/health', { headers: { Origin: 'https://example.com' } });
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('who may call what', () => {
  it('asks for a sign-in on /me', async () => {
    expect((await app.request('/me')).status).toBe(401);
  });

  it('describes the signed-in person and forbids caching', async () => {
    const response = await app.request('/me', signedInAs('CUSTOMER'));
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(meSchema.parse(await response.json()).role).toBe('CUSTOMER');
  });

  it('keeps anonymous visitors and customers out of /admin', async () => {
    expect((await app.request('/admin/me')).status).toBe(401);
    expect((await app.request('/admin/me', signedInAs('CUSTOMER'))).status).toBe(403);
    // Also for addresses that do not exist yet: the whole prefix is guarded.
    expect((await app.request('/admin/anything', signedInAs('CUSTOMER'))).status).toBe(403);
  });

  it.each(['ADMIN', 'COUNTER_STAFF', 'BAKER', 'SHIPPER'] as const)('lets %s in', async (role) => {
    const response = await app.request('/admin/me', signedInAs(role));
    expect(response.status).toBe(200);
    expect(meSchema.parse(await response.json()).role).toBe(role);
  });
});

describe('PATCH /me', () => {
  const patch = (body: unknown, role?: Me['role']) =>
    app.request('/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', ...(role ? { 'x-test-role': role } : {}) },
      body: JSON.stringify(body),
    });

  it('asks for a sign-in', async () => {
    expect((await patch({ name: 'An' })).status).toBe(401);
  });

  it('saves a trimmed name and a language, and returns the person', async () => {
    saved.length = 0;
    const response = await patch({ name: '  An  ', locale: 'en' }, 'CUSTOMER');
    expect(response.status).toBe(200);
    expect(meSchema.parse(await response.json())).toMatchObject({ name: 'An', locale: 'en' });
    expect(saved).toEqual([{ id: 'user-CUSTOMER', input: { name: 'An', locale: 'en' } }]);
  });

  it.each([{}, { name: '   ' }, { name: 'x'.repeat(61) }, { locale: 'fr' }])(
    'refuses %j',
    async (body) => {
      saved.length = 0;
      expect((await patch(body, 'CUSTOMER')).status).toBe(400);
      expect(saved).toEqual([]);
    },
  );

  it('never lets a role or a phone number through', async () => {
    saved.length = 0;
    await patch({ name: 'An', role: 'ADMIN', phoneNumber: '+84900000000' }, 'CUSTOMER');
    expect(saved).toEqual([{ id: 'user-CUSTOMER', input: { name: 'An' } }]);
  });
});

describe('/dev/otp-inbox', () => {
  const message = {
    phoneNumber: '+84901234567',
    code: '123456',
    sentAt: '2026-12-15T00:00:00.000Z',
    expiresAt: '2026-12-15T00:05:00.000Z',
  };
  const demo = (openToAll: boolean) =>
    createApp({
      currentUser: async (headers) => {
        const role = USER_ROLES.find((r) => r === headers.get('x-test-role'));
        return role ? person(role) : null;
      },
      updateProfile: async () => {},
      authHandler: async () => new Response('auth'),
      checkDatabase: async () => 'not_configured',
      catalog: createCatalogService(repository, noBatches),
      adminCatalog,
      adminBakes,
      adminOrders,
      orders: { create: notUsedHere, get: notUsedHere, list: notUsedHere, vouchers: notUsedHere },
      devTools: { otpInbox: () => [message], openToAll },
    });

  it('does not exist outside demo mode, whoever asks', async () => {
    expect((await app.request('/dev/otp-inbox')).status).toBe(404);
    expect((await app.request('/dev/otp-inbox', signedInAs('ADMIN'))).status).toBe(404);
  });

  it('shows the codes to anyone on a developer machine', async () => {
    const response = await demo(true).request('/dev/otp-inbox');
    expect(await response.json()).toEqual({ items: [message] });
  });

  it('shows the codes on a public demo to the admin only', async () => {
    const shared = demo(false);
    expect((await shared.request('/dev/otp-inbox')).status).toBe(401);
    expect((await shared.request('/dev/otp-inbox', signedInAs('BAKER'))).status).toBe(403);
    expect((await shared.request('/dev/otp-inbox', signedInAs('CUSTOMER'))).status).toBe(403);
    const response = await shared.request('/dev/otp-inbox', signedInAs('ADMIN'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
