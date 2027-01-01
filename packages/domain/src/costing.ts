// Ingredient prices. A price is what one pack costs and how much it holds, both whole numbers;
// the price of one gram, millilitre or piece is always worked out from them, never stored.

export type PackPrice = { packPriceVnd: number; packSize: number };

export const INGREDIENT_PRICE_CHANGED = 'INGREDIENT_PRICE_CHANGED';
export const RECIPE_SAVED = 'RECIPE_SAVED';

/** VND for one base unit. May have a fraction, for example 0.5 VND. */
export function unitCost({ packPriceVnd, packSize }: PackPrice): number {
  if (!(packPriceVnd > 0) || !(packSize > 0)) {
    throw new RangeError('Pack price and pack size must be above zero');
  }
  return packPriceVnd / packSize;
}

/** How much the unit price moved, in whole percent; null when there is nothing to compare with. */
export function priceChangePercent(
  previous: PackPrice | undefined,
  next: PackPrice,
): number | null {
  if (!previous) return null;
  return Math.round((unitCost(next) / unitCost(previous) - 1) * 100);
}

const unitFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 2,
});

export const formatUnitCost = (price: PackPrice) => unitFormatter.format(unitCost(price));

/** Lower case without Vietnamese marks, so "bo" finds "Bơ". */
export const foldText = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();

export type RecipeForCost = {
  /** How many pieces one batch makes. */
  yieldQty: number;
  /** Box, bag and label for one piece. */
  packagingCostVnd: number;
  items: { ingredientId: string; quantity: number; wastePercent: number }[];
};

/** The current price of each ingredient, by ingredient id. */
export type PriceList = ReadonlyMap<string, PackPrice>;

export type RecipeCost = {
  lines: { ingredientId: string; costVnd: number }[];
  batchCostVnd: number;
  /** One piece, packaging included. */
  unitCostVnd: number;
};

/**
 * What a batch and one piece cost in ingredients and packaging. Nothing is rounded here: rounding
 * each line would let the errors add up, so only what is shown gets rounded.
 */
export function recipeCost(recipe: RecipeForCost, prices: PriceList): RecipeCost {
  if (!(recipe.yieldQty > 0)) throw new RangeError('A batch must make at least one piece');
  const lines = recipe.items.map(({ ingredientId, quantity, wastePercent }) => {
    const price = prices.get(ingredientId);
    if (!price) throw new RangeError(`No price for ingredient ${ingredientId}`);
    // Multiplied before divided, so whole numbers stay exact as long as possible.
    const used = quantity * (100 + wastePercent);
    return { ingredientId, costVnd: (used * price.packPriceVnd) / (100 * price.packSize) };
  });
  const batchCostVnd = lines.reduce((sum, line) => sum + line.costVnd, 0);
  return {
    lines,
    batchCostVnd,
    unitCostVnd: batchCostVnd / recipe.yieldQty + recipe.packagingCostVnd,
  };
}

/** What is left of the selling price after the cost of the piece, in percent. */
export function grossMargin(priceVnd: number, unitCostVnd: number): number {
  if (!(priceVnd > 0)) throw new RangeError('A selling price must be above zero');
  return ((priceVnd - unitCostVnd) * 100) / priceVnd;
}

/** The menu warns below this margin. */
export const MARGIN_WARNING_PERCENT = 60;

/** A margin exactly on the threshold is fine; only below it is a warning. */
export const isLowMargin = (marginPercent: number, thresholdPercent: number) =>
  marginPercent < thresholdPercent;

/** The lowest whole price that reaches the margin asked for. */
export function suggestedPrice(unitCostVnd: number, targetMarginPercent: number): number {
  if (!(targetMarginPercent >= 0 && targetMarginPercent < 100)) {
    throw new RangeError('A target margin must be from 0 to below 100 percent');
  }
  return Math.ceil((unitCostVnd * 100) / (100 - targetMarginPercent));
}

/** "What if this ingredient cost more?": a changed copy of the price list; nothing is saved. */
export function raisePrice(prices: PriceList, ingredientId: string, percent: number): PriceList {
  const price = prices.get(ingredientId);
  if (!price) return prices;
  if (!(percent > -100)) throw new RangeError('A price can not fall to nothing');
  return new Map(prices).set(ingredientId, {
    packSize: price.packSize,
    packPriceVnd: (price.packPriceVnd * (100 + percent)) / 100,
  });
}

export type IngredientUnit = 'G' | 'ML' | 'PCS';

/**
 * An amount somebody can weigh: whole grams and millilitres, half ones below ten, and whole eggs
 * rounded up. Never rounds an ingredient away to nothing.
 */
export function roundQuantity(quantity: number, unit: IngredientUnit): number {
  if (!(quantity > 0)) throw new RangeError('An amount must be above zero');
  if (unit === 'PCS') return Math.ceil(quantity);
  if (quantity >= 10) return Math.round(quantity);
  return Math.max(0.5, Math.round(quantity * 2) / 2);
}

/**
 * The weighing table for a number of pieces other than one batch. Waste is not added: it is part of
 * the cost of a batch, not of what goes on the scale.
 */
export function scaleRecipe<T extends { quantity: number; unit: IngredientUnit }>(
  recipe: { yieldQty: number; items: T[] },
  wanted: number,
): (T & { scaled: number })[] {
  if (!(recipe.yieldQty > 0)) throw new RangeError('A batch must make at least one piece');
  if (!(Number.isInteger(wanted) && wanted > 0)) {
    throw new RangeError('The number of pieces must be a whole number above zero');
  }
  // Multiplied before divided, so whole results stay exact.
  return recipe.items.map((item) => ({
    ...item,
    scaled: roundQuantity((item.quantity * wanted) / recipe.yieldQty, item.unit),
  }));
}

/** Grams and millilitres added together, for the baker to check the bowl; pieces are left out. */
export const doughWeight = (lines: { scaled: number; unit: IngredientUnit }[]) =>
  lines.reduce((sum, line) => (line.unit === 'PCS' ? sum : sum + line.scaled), 0);
