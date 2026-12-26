import { foldText, priceChangePercent } from '@scorns/domain/costing';
import { vnDateKey } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import {
  INGREDIENTS_PER_PAGE,
  ingredientSchema,
  PRICES_PER_PAGE,
  type PriceInput,
  priceHistorySchema,
} from '@scorns/shared/ingredients';
import { pageWindow } from '@scorns/shared/pages';
import type {
  IngredientRepository,
  IngredientRow,
  PriceRow,
} from '../repositories/ingredient-repository';
import { AppError } from '../utils/errors';

const TREND_POINTS = 12;

const toPrice = (row: PriceRow) => ({
  packPriceVnd: row.packPriceVnd,
  packSize: row.packSize,
  effectiveFrom: row.effectiveFrom.toISOString().slice(0, 10),
});

function toIngredient(row: IngredientRow) {
  const [current, previous] = row.prices;
  return ingredientSchema.parse({
    ...row,
    price: current && toPrice(current),
    changePercent: current ? priceChangePercent(previous, current) : null,
  });
}

const missing = () => new AppError('NOT_FOUND', 404, 'No such ingredient');

export function createIngredientService(
  repository: IngredientRepository,
  now: () => Date = () => new Date(),
): NonNullable<ApiSources['ingredients']> {
  /** A price can be dated back, never forward: the newest row is the price in force today. */
  function toData(input: PriceInput) {
    if (input.effectiveFrom > vnDateKey(now())) {
      throw new AppError('FUTURE_DATE', 400, 'A price can not start in the future');
    }
    return { ...input, effectiveFrom: new Date(input.effectiveFrom) };
  }

  return {
    async list(query) {
      // A bakery has dozens of ingredients, and their names are JSON: searched and sorted here.
      const all = (await repository.list()).map(toIngredient);
      const needle = foldText(query.q ?? '');
      const locale = query.locale ?? 'vi';
      const found = all
        .filter((item) => `${foldText(item.name.vi)}\n${foldText(item.name.en)}`.includes(needle))
        .sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale));
      const window = pageWindow({ pageSize: INGREDIENTS_PER_PAGE, ...query });
      return {
        items: window ? found.slice(window.skip, window.skip + window.take) : found,
        total: found.length,
      };
    },

    async create(actorId, input) {
      const price = toData(input.price);
      return toIngredient(await repository.create(actorId, { ...input, price }));
    },

    async rename(id, input) {
      const row = await repository.rename(id, input.name);
      if (!row) throw missing();
      return toIngredient(row);
    },

    async addPrice(actorId, id, input) {
      const row = await repository.addPrice(actorId, id, toData(input));
      if (!row) throw missing();
      return toIngredient(row);
    },

    async history(id, query) {
      const rows = await repository.history(id);
      if (!rows) throw missing();
      const skip = (query.page - 1) * (query.pageSize ?? PRICES_PER_PAGE);
      const items = rows.slice(skip, skip + (query.pageSize ?? PRICES_PER_PAGE));
      return priceHistorySchema.parse({
        items: items.map((row, index) => ({
          ...toPrice(row),
          id: row.id,
          changePercent: priceChangePercent(rows[skip + index + 1], row),
          by: row.createdBy?.name ?? null,
        })),
        total: rows.length,
        trend: rows.slice(0, TREND_POINTS).reverse().map(toPrice),
      });
    },
  };
}
