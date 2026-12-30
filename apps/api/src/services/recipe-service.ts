import { foldText } from '@scorns/domain/costing';
import type { ApiSources } from '@scorns/shared/api';
import { pageWindow } from '@scorns/shared/pages';
import { RECIPES_PER_PAGE, recipeListSchema, recipeSchema } from '@scorns/shared/recipes';
import type { ProductRecipeRow, RecipeRepository } from '../repositories/recipe-repository';
import { AppError } from '../utils/errors';

const missing = () => new AppError('NOT_FOUND', 404, 'No such product');

/** What a recipe costs is the admin's business, so money is added only when asked for. */
function toRecipe(row: ProductRecipeRow, withCosts: boolean) {
  const { recipe } = row;
  return recipeSchema.parse({
    productId: row.id,
    name: row.name,
    recipe: recipe && {
      yieldQty: recipe.yieldQty,
      ...(withCosts ? { packagingCostVnd: recipe.packagingCostVnd } : {}),
      items: recipe.items.map(({ ingredient, ...item }) => ({ ...item, ...ingredient })),
    },
  });
}

export function createRecipeService(
  repository: RecipeRepository,
): NonNullable<ApiSources['recipes']> {
  return {
    async list(query) {
      // A bakery has dozens of products, and their names are JSON: searched and sorted here.
      const all = recipeListSchema.shape.items.parse(
        (await repository.list()).map((row) => ({
          productId: row.id,
          name: row.name,
          yieldQty: row.recipe?.yieldQty ?? null,
          itemCount: row.recipe?._count.items ?? 0,
        })),
      );
      const needle = foldText(query.q ?? '');
      const locale = query.locale ?? 'vi';
      // Written recipes first, then by name.
      const found = all
        .filter((item) => `${foldText(item.name.vi)}\n${foldText(item.name.en)}`.includes(needle))
        .sort(
          (a, b) =>
            Number(b.itemCount > 0) - Number(a.itemCount > 0) ||
            a.name[locale].localeCompare(b.name[locale], locale),
        );
      const window = pageWindow({ pageSize: RECIPES_PER_PAGE, ...query });
      return {
        items: window ? found.slice(window.skip, window.skip + window.take) : found,
        total: found.length,
      };
    },

    async get(productId, withCosts) {
      const row = await repository.find(productId);
      if (!row) throw missing();
      return toRecipe(row, withCosts);
    },

    async save(actorId, productId, input) {
      const ids = input.items.map((item) => item.ingredientId);
      if ((await repository.countIngredients(ids)) !== ids.length) {
        throw new AppError('UNKNOWN_INGREDIENT', 400, 'One of the ingredients does not exist');
      }
      const row = await repository.save(actorId, productId, input);
      if (!row) throw missing();
      return toRecipe(row, true);
    },
  };
}
