import type { Me } from '@scorns/shared/auth';
import { type RecipeInput, recipeListSchema, recipeSchema } from '@scorns/shared/recipes';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { ProductRecipeRow, RecipeRepository } from './repositories/recipe-repository';
import { createRecipeService } from './services/recipe-service';

const ingredients = {
  flour: { name: { vi: 'Bột mì', en: 'Flour' }, unit: 'G' as const },
  butter: { name: { vi: 'Bơ', en: 'Butter' }, unit: 'G' as const },
};

/** The recipe routes over rows kept in memory, with the real service. */
function setup() {
  const rows: ProductRecipeRow[] = [
    { id: 'almond', name: { vi: 'Hạnh nhân', en: 'Almond' }, recipe: null },
    { id: 'butter-croissant', name: { vi: 'Sừng bò bơ', en: 'Butter croissant' }, recipe: null },
  ];
  const find = (id: string) => rows.find((row) => row.id === id) ?? null;
  const repository: RecipeRepository = {
    list: async () =>
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        recipe: row.recipe && {
          yieldQty: row.recipe.yieldQty,
          _count: { items: row.recipe.items.length },
        },
      })),
    find: async (id) => find(id),
    countIngredients: async (ids) => ids.filter((id) => id in ingredients).length,
    save: async (_actor, id, input) => {
      const row = find(id);
      if (row) {
        row.recipe = {
          ...input,
          items: input.items.map((item) => ({
            ...item,
            ingredient: ingredients[item.ingredientId as keyof typeof ingredients],
          })),
        };
      }
      return row;
    },
  };
  const app = createApp({
    currentUser: async (headers: Headers) => {
      const role = headers.get('x-test-role') as Me['role'] | null;
      return role ? ({ id: role, role } as Me) : null;
    },
    recipes: createRecipeService(repository),
  } as unknown as Parameters<typeof createApp>[0]);
  const call = (path: string, role: string, method = 'GET', body?: unknown) =>
    app.request(path, {
      method,
      headers: { 'x-test-role': role, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { call };
}

const recipe: RecipeInput = {
  yieldQty: 24,
  packagingCostVnd: 1500,
  items: [
    { ingredientId: 'flour', quantity: 1000, wastePercent: 2 },
    { ingredientId: 'butter', quantity: 500, wastePercent: 3 },
  ],
};
const path = '/admin/recipes/butter-croissant';

describe('recipes', () => {
  it('saves a recipe and keeps the order of its lines', async () => {
    const { call } = setup();
    expect((await call(path, 'ADMIN', 'PUT', recipe)).status).toBe(200);

    const saved = recipeSchema.parse(await (await call(path, 'ADMIN')).json());
    expect(saved.recipe?.yieldQty).toBe(24);
    expect(saved.recipe?.packagingCostVnd).toBe(1500);
    expect(saved.recipe?.items.map((item) => item.ingredientId)).toEqual(['flour', 'butter']);
  });

  it('shows a baker the recipe without any money', async () => {
    const { call } = setup();
    await call(path, 'ADMIN', 'PUT', recipe);
    const body = await (await call(path, 'BAKER')).text();
    expect(body).toContain('"quantity":1000');
    expect(body).not.toMatch(/cost|price|vnd/i);
  });

  it('lets only the admin save', async () => {
    const { call } = setup();
    for (const role of ['BAKER', 'COUNTER_STAFF', 'SHIPPER', 'CUSTOMER']) {
      expect((await call(path, role, 'PUT', recipe)).status).toBe(403);
    }
    expect((await call(path, 'COUNTER_STAFF')).status).toBe(403);
    expect((await call('/admin/recipes', 'CUSTOMER')).status).toBe(403);
  });

  it('refuses numbers that make no sense and repeated ingredients', async () => {
    const { call } = setup();
    const [flour] = recipe.items;
    for (const wrong of [
      { yieldQty: 0 },
      { items: [] },
      { items: [flour, flour] },
      { items: [{ ...flour, quantity: 0 }] },
      { items: [{ ...flour, wastePercent: 101 }] },
    ]) {
      expect((await call(path, 'ADMIN', 'PUT', { ...recipe, ...wrong })).status).toBe(400);
    }
  });

  it('refuses an unknown ingredient and an unknown product', async () => {
    const { call } = setup();
    const unknown = await call(path, 'ADMIN', 'PUT', {
      ...recipe,
      items: [{ ingredientId: 'nope', quantity: 1, wastePercent: 0 }],
    });
    expect(unknown.status).toBe(400);
    expect(await unknown.json()).toMatchObject({ error: { code: 'UNKNOWN_INGREDIENT' } });
    expect((await call('/admin/recipes/nope', 'ADMIN', 'PUT', recipe)).status).toBe(404);
    expect((await call('/admin/recipes/nope', 'BAKER')).status).toBe(404);
  });

  it('lists written recipes first', async () => {
    const { call } = setup();
    await call(path, 'ADMIN', 'PUT', recipe);
    const list = recipeListSchema.parse(await (await call('/admin/recipes', 'BAKER')).json());
    expect(list.items.map((item) => [item.productId, item.itemCount])).toEqual([
      ['butter-croissant', 2],
      ['almond', 0],
    ]);
  });
});
