import type { Me } from '@scorns/shared/auth';
import { ingredientListSchema, priceHistorySchema } from '@scorns/shared/ingredients';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type {
  IngredientRepository,
  IngredientRow,
  PriceData,
} from './repositories/ingredient-repository';
import { createIngredientService } from './services/ingredient-service';

const NOW = new Date('2026-12-26T03:00:00Z');

/** The ingredient routes over rows kept in memory, with the real service. */
function setup() {
  let next = 0;
  const price = (data: PriceData) => ({ ...data, id: `p${++next}`, createdBy: { name: 'An' } });
  const rows: IngredientRow[] = [
    {
      id: 'butter',
      name: { vi: 'Bơ lạt', en: 'Unsalted butter' },
      unit: 'G',
      prices: [
        price({ packPriceVnd: 250_000, packSize: 1000, effectiveFrom: new Date('2026-12-01') }),
      ],
    },
  ];
  const find = (id: string) => rows.find((row) => row.id === id) ?? null;
  const repository: IngredientRepository = {
    list: async () => rows,
    create: async (_actor, data) => {
      const row = {
        id: `i${++next}`,
        name: data.name,
        unit: data.unit,
        prices: [price(data.price)],
      };
      rows.push(row);
      return row;
    },
    rename: async (id, name) => {
      const row = find(id);
      if (row) row.name = name;
      return row;
    },
    addPrice: async (_actor, id, data) => {
      const row = find(id);
      row?.prices.push(price(data));
      row?.prices.sort((a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime());
      return row;
    },
    history: async (id) => find(id)?.prices ?? null,
  };
  const app = createApp({
    currentUser: async (headers: Headers) => {
      const role = headers.get('x-test-role') as Me['role'] | null;
      return role ? ({ id: role, role } as Me) : null;
    },
    ingredients: createIngredientService(repository, () => NOW),
  } as unknown as Parameters<typeof createApp>[0]);
  const call = (path: string, role: string, method = 'GET', body?: unknown) =>
    app.request(path, {
      method,
      headers: { 'x-test-role': role, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { call };
}

const butter = { packPriceVnd: 265_000, packSize: 1000, effectiveFrom: '2026-12-26' };

describe('ingredients', () => {
  it('adds a new price row and keeps the old one', async () => {
    const { call } = setup();
    const saved = await call('/admin/ingredients/butter/prices', 'ADMIN', 'POST', butter);
    expect(saved.status).toBe(201);
    expect(await saved.json()).toMatchObject({ price: butter, changePercent: 6 });

    const history = priceHistorySchema.parse(
      await (await call('/admin/ingredients/butter/prices', 'ADMIN')).json(),
    );
    expect(history.total).toBe(2);
    expect(history.items.map((item) => item.packPriceVnd)).toEqual([265_000, 250_000]);
    expect(history.items.map((item) => item.changePercent)).toEqual([6, null]);
    expect(history.trend.map((point) => point.packPriceVnd)).toEqual([250_000, 265_000]);
  });

  it('refuses a price that starts tomorrow', async () => {
    const { call } = setup();
    const response = await call('/admin/ingredients/butter/prices', 'ADMIN', 'POST', {
      ...butter,
      effectiveFrom: '2026-12-27',
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'FUTURE_DATE' } });
  });

  it('refuses a price that is not a positive whole number', async () => {
    const { call } = setup();
    for (const wrong of [{ packPriceVnd: 0 }, { packPriceVnd: 1.5 }, { packSize: 0 }]) {
      const response = await call('/admin/ingredients/butter/prices', 'ADMIN', 'POST', {
        ...butter,
        ...wrong,
      });
      expect(response.status).toBe(400);
    }
  });

  it('finds names without their marks and sorts them', async () => {
    const { call } = setup();
    await call('/admin/ingredients', 'ADMIN', 'POST', {
      name: { vi: 'Đường', en: 'Sugar' },
      unit: 'G',
      price: butter,
    });
    const list = async (query: string) =>
      ingredientListSchema
        .parse(await (await call(`/admin/ingredients${query}`, 'ADMIN')).json())
        .items.map((item) => item.name.en);
    expect(await list('')).toEqual(['Unsalted butter', 'Sugar']);
    expect(await list('?locale=en')).toEqual(['Sugar', 'Unsalted butter']);
    expect(await list('?q=duong')).toEqual(['Sugar']);
  });

  it('renames, and answers 404 for an unknown ingredient', async () => {
    const { call } = setup();
    const name = { vi: 'Bơ', en: 'Butter' };
    expect((await call('/admin/ingredients/butter', 'ADMIN', 'PATCH', { name })).status).toBe(200);
    expect((await call('/admin/ingredients/nope', 'ADMIN', 'PATCH', { name })).status).toBe(404);
    expect((await call('/admin/ingredients/nope/prices', 'ADMIN')).status).toBe(404);
  });

  it('is for the admin only', async () => {
    const { call } = setup();
    for (const role of ['COUNTER_STAFF', 'BAKER', 'SHIPPER', 'CUSTOMER']) {
      expect((await call('/admin/ingredients', role)).status).toBe(403);
      expect((await call('/admin/ingredients/butter/prices', role, 'POST', butter)).status).toBe(
        403,
      );
    }
  });
});
