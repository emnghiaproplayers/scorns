import { type Costing, costingSchema } from '@scorns/shared/costing';
import { type Dashboard, dashboardSchema } from '@scorns/shared/dashboard';
import {
  INGREDIENTS_PER_PAGE,
  type IngredientList,
  type IngredientRename,
  ingredientListSchema,
  ingredientSchema,
  type NewIngredient,
  PRICES_PER_PAGE,
  type PriceHistory,
  type PriceInput,
  priceHistorySchema,
} from '@scorns/shared/ingredients';
import {
  RECIPES_PER_PAGE,
  type RecipeInput,
  type RecipeList,
  recipeListSchema,
  recipeSchema,
} from '@scorns/shared/recipes';
import {
  type NewStaff,
  type StaffList,
  type StaffUpdate,
  staffListSchema,
  staffMemberSchema,
} from '@scorns/shared/staff';
import { type StoreSettings, storeSettingsSchema } from '@scorns/shared/store';
import { ApiError } from '@/services/admin-catalog';

async function call(path: string, method = 'GET', body?: unknown): Promise<unknown> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as {
      error?: { code?: string };
    } | null;
    throw new ApiError(response.status, failure?.error?.code ?? 'UNKNOWN');
  }
  return response.json();
}

export const STAFF_PER_PAGE = 10;

export const fetchDashboard = async (): Promise<Dashboard> =>
  dashboardSchema.parse(await call('/admin/dashboard'));

export const fetchCosting = async (): Promise<Costing> =>
  costingSchema.parse(await call('/admin/costing'));

export const fetchStaff = async (page: number): Promise<StaffList> =>
  staffListSchema.parse(await call(`/admin/staff?page=${page}&pageSize=${STAFF_PER_PAGE}`));

export const addStaff = async (input: NewStaff) =>
  staffMemberSchema.parse(await call('/admin/staff', 'POST', input));

export const updateStaff = async (id: string, input: StaffUpdate) =>
  staffMemberSchema.parse(await call(`/admin/staff/${encodeURIComponent(id)}`, 'PATCH', input));

export const fetchSettings = async (): Promise<StoreSettings> =>
  storeSettingsSchema.parse(await call('/admin/settings'));

export const saveSettings = async (input: StoreSettings) =>
  storeSettingsSchema.parse(await call('/admin/settings', 'PUT', input));

export const fetchIngredients = async (query: {
  page: number;
  q: string;
  locale: string;
}): Promise<IngredientList> => {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(INGREDIENTS_PER_PAGE),
    locale: query.locale,
    ...(query.q ? { q: query.q } : {}),
  });
  return ingredientListSchema.parse(await call(`/admin/ingredients?${params}`));
};

const ingredientPath = (id: string) => `/admin/ingredients/${encodeURIComponent(id)}`;

export const addIngredient = async (input: NewIngredient) =>
  ingredientSchema.parse(await call('/admin/ingredients', 'POST', input));

export const renameIngredient = async (id: string, input: IngredientRename) =>
  ingredientSchema.parse(await call(ingredientPath(id), 'PATCH', input));

export const addPrice = async (id: string, input: PriceInput) =>
  ingredientSchema.parse(await call(`${ingredientPath(id)}/prices`, 'POST', input));

export const fetchPrices = async (id: string, page: number): Promise<PriceHistory> =>
  priceHistorySchema.parse(
    await call(`${ingredientPath(id)}/prices?page=${page}&pageSize=${PRICES_PER_PAGE}`),
  );

/** Every ingredient, for picking recipe lines. */
export const fetchAllIngredients = async (locale: string): Promise<IngredientList> =>
  ingredientListSchema.parse(await call(`/admin/ingredients?locale=${locale}`));

export const fetchRecipes = async (query: {
  page: number;
  q: string;
  locale: string;
}): Promise<RecipeList> => {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(RECIPES_PER_PAGE),
    locale: query.locale,
    ...(query.q ? { q: query.q } : {}),
  });
  return recipeListSchema.parse(await call(`/admin/recipes?${params}`));
};

export const fetchRecipe = async (productId: string) =>
  recipeSchema.parse(await call(`/admin/recipes/${encodeURIComponent(productId)}`));

export const saveRecipe = async (productId: string, input: RecipeInput) =>
  recipeSchema.parse(await call(`/admin/recipes/${encodeURIComponent(productId)}`, 'PUT', input));
