import { describe, expect, it } from 'vitest';
import { doughWeight, type IngredientUnit, roundQuantity, scaleRecipe } from './costing';

const line = (quantity: number, unit: IngredientUnit = 'G') => ({ quantity, unit });

// One batch of 24 croissants, as in the seed of the design; the 60-piece figures are worked by hand.
const croissant = {
  yieldQty: 24,
  items: [
    line(1000),
    line(500),
    line(500, 'ML'),
    line(120),
    line(20),
    line(15),
    line(2, 'PCS'),
    line(5, 'ML'),
  ],
};

describe('roundQuantity', () => {
  it('rounds to a whole gram from ten up', () => {
    expect(roundQuantity(10.4, 'G')).toBe(10);
    expect(roundQuantity(37.5, 'G')).toBe(38);
  });

  it('rounds to half a gram below ten', () => {
    expect(roundQuantity(6.25, 'ML')).toBe(6.5);
    expect(roundQuantity(3.2, 'G')).toBe(3);
    expect(roundQuantity(9.8, 'G')).toBe(10);
  });

  it('never rounds an ingredient away', () => {
    expect(roundQuantity(0.04, 'G')).toBe(0.5);
  });

  it('rounds pieces up', () => {
    expect(roundQuantity(2.1, 'PCS')).toBe(3);
    expect(roundQuantity(2, 'PCS')).toBe(2);
  });

  it('refuses an amount of nothing', () => {
    expect(() => roundQuantity(0, 'G')).toThrow(RangeError);
  });
});

describe('scaleRecipe', () => {
  it('gives the weighing table for 60 croissants', () => {
    expect(scaleRecipe(croissant, 60).map((item) => item.scaled)).toEqual([
      2500, 1250, 1250, 300, 50, 38, 5, 13,
    ]);
  });

  it('gives the recipe back for exactly one batch', () => {
    expect(scaleRecipe(croissant, 24).map((item) => item.scaled)).toEqual([
      1000, 500, 500, 120, 20, 15, 2, 5,
    ]);
  });

  it('scales down', () => {
    expect(scaleRecipe(croissant, 6).map((item) => item.scaled)).toEqual([
      250, 125, 125, 30, 5, 4, 1, 1.5,
    ]);
  });

  it('refuses part of a piece or none', () => {
    expect(() => scaleRecipe(croissant, 0)).toThrow(RangeError);
    expect(() => scaleRecipe(croissant, 2.5)).toThrow(RangeError);
  });

  it('adds up grams and millilitres but not eggs', () => {
    expect(doughWeight(scaleRecipe(croissant, 60))).toBe(5401);
  });
});
