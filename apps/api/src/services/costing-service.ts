import { grossMargin, unitCost } from '@scorns/domain/costing';
import type { ApiSources } from '@scorns/shared/api';
import { costingSchema } from '@scorns/shared/costing';
import type { CostingRepository } from '../repositories/costing-repository';

export function createCostingService(
  repository: CostingRepository,
): NonNullable<ApiSources['costing']> {
  return async () => {
    const [costs, ingredients, onSale] = await Promise.all([
      repository.costs(),
      repository.ingredients(),
      repository.countOnSale(),
    ]);
    const margin = (row: (typeof costs)[number]) => grossMargin(row.priceVnd, row.unitCostVnd);
    return costingSchema.parse({
      items: [...costs].sort((a, b) => margin(a) - margin(b)),
      ingredients: ingredients.flatMap(({ prices: [price], ...ingredient }) =>
        price ? [{ ...ingredient, unitCostVnd: unitCost(price) }] : [],
      ),
      withoutRecipe: Math.max(0, onSale - costs.length),
    });
  };
}
