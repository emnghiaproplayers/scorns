import { describe, expect, it } from 'vitest';
import { categories, products, reheatGuides } from './seed-data';

const unique = (values: string[]) => new Set(values).size === values.length;

describe('seed data', () => {
  it('has 7 categories and 20 products with unique slugs', () => {
    expect(categories).toHaveLength(7);
    expect(products).toHaveLength(20);
    expect(unique(categories.map((c) => c.slug))).toBe(true);
    expect(unique(products.map((p) => p.slug))).toBe(true);
  });

  it('gives every name, description and storage note in both languages', () => {
    const texts = [
      ...categories.map((c) => c.name),
      ...products.flatMap((p) => [p.name, p.description, p.storageNotes]),
      ...reheatGuides.flatMap((g) => g.steps),
    ];
    for (const value of texts) {
      expect(value.vi.trim()).not.toBe('');
      expect(value.en.trim()).not.toBe('');
    }
  });

  it('lets customers hold only the hot flavours', () => {
    const held = products.filter((p) => p.reservable).map((p) => p.slug);
    expect(held).toEqual(['matcha-croissant', 'bacon-croissant', 'cheese-popcorn']);
    expect(products.filter((p) => p.category === 'popcorn')).toHaveLength(3);
  });

  it('prices products in whole VND', () => {
    for (const p of products) {
      expect(Number.isInteger(p.priceVnd), p.slug).toBe(true);
      expect(p.priceVnd, p.slug).toBeGreaterThan(0);
    }
  });

  it('only points at categories and products that exist', () => {
    const categorySlugs = categories.map((c) => c.slug);
    const productSlugs = products.map((p) => p.slug);
    for (const p of products) expect(categorySlugs).toContain(p.category);
    for (const g of reheatGuides) expect(productSlugs).toContain(g.slug);
    expect(unique(reheatGuides.map((g) => `${g.slug}:${g.device}`))).toBe(true);
  });
});
