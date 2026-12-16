import { ALLERGENS, type Allergen } from '@scorns/shared/catalog';

/** Keeps only known allergens from `?exclude=GLUTEN,DAIRY`, without repeats. */
export function parseExcluded(value: string | undefined): Allergen[] {
  const wanted = new Set((value ?? '').split(','));
  return ALLERGENS.filter((allergen) => wanted.has(allergen));
}

/** The address of the menu with a filter: the same filter always has the same address. */
export function menuHref(filter: { category?: string; exclude: Allergen[] }): string {
  const query = new URLSearchParams();
  if (filter.category) query.set('category', filter.category);
  if (filter.exclude.length) query.set('exclude', filter.exclude.join(','));
  const text = query.toString();
  return text ? `/menu?${text}` : '/menu';
}
