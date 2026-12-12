import { describe, expect, it } from 'vitest';
import { categories, products, reheatGuides } from './seed-data';

const unique = (values: string[]) => new Set(values).size === values.length;

describe('seed data', () => {
  it('has 6 categories and 15 products with unique slugs', () => {
    expect(categories).toHaveLength(6);
    expect(products).toHaveLength(15);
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
