import { describe, expect, it } from 'vitest';
import { foldText, formatUnitCost, priceChangePercent, unitCost } from './costing';

describe('unitCost', () => {
  it('divides the pack price by what the pack holds', () => {
    expect(unitCost({ packPriceVnd: 250_000, packSize: 1000 })).toBe(250);
    expect(unitCost({ packPriceVnd: 550_000, packSize: 25_000 })).toBe(22);
    expect(unitCost({ packPriceVnd: 32_000, packSize: 10 })).toBe(3200);
    expect(unitCost({ packPriceVnd: 500, packSize: 1000 })).toBe(0.5);
  });

  it('refuses an empty pack or a free one', () => {
    expect(() => unitCost({ packPriceVnd: 1000, packSize: 0 })).toThrow(RangeError);
    expect(() => unitCost({ packPriceVnd: 0, packSize: 100 })).toThrow(RangeError);
  });

  it('keeps the fraction when shown', () => {
    expect(formatUnitCost({ packPriceVnd: 500, packSize: 1000 })).toContain('0,5');
  });
});

describe('priceChangePercent', () => {
  const before = { packPriceVnd: 250_000, packSize: 1000 };

  it('compares unit prices, not pack prices', () => {
    expect(priceChangePercent(before, { packPriceVnd: 265_000, packSize: 1000 })).toBe(6);
    expect(priceChangePercent(before, { packPriceVnd: 1_200_000, packSize: 5000 })).toBe(-4);
  });

  it('has nothing to say about a first price', () => {
    expect(priceChangePercent(undefined, before)).toBeNull();
  });
});

describe('foldText', () => {
  it('drops Vietnamese marks', () => {
    expect(foldText('Đường Bơ lạt')).toBe('duong bo lat');
  });
});
