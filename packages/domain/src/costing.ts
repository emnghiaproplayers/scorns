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
