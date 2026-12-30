import { describe, expect, it } from 'vitest';
import {
  grossMargin,
  isLowMargin,
  type PriceList,
  type RecipeForCost,
  raisePrice,
  recipeCost,
  suggestedPrice,
} from './costing';

// Every expected number below was worked out by hand.
const prices: PriceList = new Map([
  ['flour', { packPriceVnd: 550_000, packSize: 25_000 }], // 22 per g
  ['butter', { packPriceVnd: 250_000, packSize: 1000 }], // 250 per g
  ['milk', { packPriceVnd: 36_000, packSize: 1000 }], // 36 per ml
  ['sugar', { packPriceVnd: 24_000, packSize: 1000 }], // 24 per g
  ['salt', { packPriceVnd: 8000, packSize: 1000 }], // 8 per g
  ['yeast', { packPriceVnd: 95_000, packSize: 500 }], // 190 per g
  ['eggs', { packPriceVnd: 32_000, packSize: 10 }], // 3200 each
  ['vanilla', { packPriceVnd: 85_000, packSize: 100 }], // 850 per ml
]);

const line = (ingredientId: string, quantity: number, wastePercent = 0) => ({
  ingredientId,
  quantity,
  wastePercent,
});

const croissant: RecipeForCost = {
  yieldQty: 24,
  packagingCostVnd: 1500,
  items: [
    line('flour', 1000, 2),
    line('butter', 500, 3),
    line('milk', 500, 2),
    line('sugar', 120),
    line('salt', 20),
    line('yeast', 15),
    line('eggs', 2),
    line('vanilla', 5),
  ],
};

const plain = (items: RecipeForCost['items'], yieldQty = 1, packagingCostVnd = 0) =>
  recipeCost({ yieldQty, packagingCostVnd, items }, prices);

describe('recipeCost', () => {
  it('prices each line with its waste', () => {
    const { lines } = recipeCost(croissant, prices);
    expect(lines.map((item) => item.costVnd)).toEqual([
      22_440, 128_750, 18_360, 2880, 160, 2850, 6400, 4250,
    ]);
  });

  it('adds the lines into the batch', () => {
    expect(recipeCost(croissant, prices).batchCostVnd).toBe(186_090);
  });

  it('shares the batch between the pieces and adds packaging to each', () => {
    expect(recipeCost(croissant, prices).unitCostVnd).toBe(9253.75);
  });

  it('wastes nothing at 0 percent and doubles at 100', () => {
    expect(plain([line('butter', 10)]).batchCostVnd).toBe(2500);
    expect(plain([line('butter', 10, 100)]).batchCostVnd).toBe(5000);
  });

  it('does not round line by line', () => {
    // Half a dong each: three of them are 1.5, not 0 and not 3.
    const cheap: PriceList = new Map(
      ['a', 'b', 'c'].map((id) => [id, { packPriceVnd: 500, packSize: 1000 }]),
    );
    const items = ['a', 'b', 'c'].map((id) => line(id, 1));
    expect(recipeCost({ yieldQty: 1, packagingCostVnd: 0, items }, cheap).batchCostVnd).toBe(1.5);
  });

  it('keeps the fraction of a piece', () => {
    expect(plain([line('flour', 100)], 3).unitCostVnd).toBeCloseTo(733.333, 3);
  });

  it('counts pieces as well as grams', () => {
    expect(plain([line('eggs', 3, 10)]).batchCostVnd).toBe(10_560);
  });

  it('refuses a missing price and an empty batch', () => {
    expect(() => plain([line('cream', 1)])).toThrow('No price for ingredient cream');
    expect(() => plain([line('flour', 1)], 0)).toThrow(RangeError);
  });
});

describe('margin', () => {
  it('is what is left of the price', () => {
    expect(grossMargin(45_000, 9253.75)).toBeCloseTo(79.436, 3);
    expect(grossMargin(10_000, 4000)).toBe(60);
  });

  it('goes below zero when a piece is sold at a loss', () => {
    expect(grossMargin(10_000, 12_500)).toBe(-25);
  });

  it('refuses a product with no price', () => {
    expect(() => grossMargin(0, 100)).toThrow(RangeError);
  });

  it('warns only below the threshold', () => {
    expect(isLowMargin(60, 60)).toBe(false);
    expect(isLowMargin(59.99, 60)).toBe(true);
  });

  it('suggests the lowest whole price that reaches a margin', () => {
    expect(suggestedPrice(9253.75, 60)).toBe(23_135);
    expect(suggestedPrice(4000, 60)).toBe(10_000);
    expect(() => suggestedPrice(4000, 100)).toThrow(RangeError);
  });
});

describe('raisePrice', () => {
  it('changes one price in a copy', () => {
    const dearer = raisePrice(prices, 'butter', 15);
    expect(recipeCost(croissant, dearer).batchCostVnd).toBe(205_402.5);
    expect(recipeCost(croissant, prices).batchCostVnd).toBe(186_090);
  });

  it('can also lower a price', () => {
    expect(recipeCost(croissant, raisePrice(prices, 'butter', -20)).batchCostVnd).toBe(160_340);
  });

  it('turns a product red when the rise takes it under the threshold', () => {
    const recipe = { yieldQty: 1, packagingCostVnd: 0, items: [line('butter', 100)] };
    const margin = (list: PriceList) => grossMargin(70_000, recipeCost(recipe, list).unitCostVnd);
    expect(isLowMargin(margin(prices), 60)).toBe(false);
    expect(isLowMargin(margin(raisePrice(prices, 'butter', 20)), 60)).toBe(true);
  });

  it('leaves the list alone for an unknown ingredient, and refuses a free one', () => {
    expect(raisePrice(prices, 'cream', 50)).toBe(prices);
    expect(() => raisePrice(prices, 'butter', -100)).toThrow(RangeError);
  });
});
