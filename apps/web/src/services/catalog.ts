import {
  type OvenBoard,
  ovenBoardSchema,
  type ProductDetail,
  productDetailSchema,
} from '@scorns/shared/bakes';
import {
  type Category,
  categoryListSchema,
  type ProductList,
  productListSchema,
} from '@scorns/shared/catalog';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

/** The menu changes rarely, so a page may be up to this many seconds old. */
const REVALIDATE_SECONDS = 30;

async function get(path: string) {
  return fetch(`${apiOrigin}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });
}

/** The next batches for the home page; null when the API cannot say. */
export async function fetchOvenPreview(): Promise<OvenBoard | null> {
  try {
    const response = await fetch(`${apiOrigin}/oven`, { cache: 'no-store' });
    return response.ok ? ovenBoardSchema.parse(await response.json()) : null;
  } catch {
    return null;
  }
}

/** Server-side reads of the public catalogue, for pages that search engines must see. */
export async function fetchCategories(): Promise<Category[]> {
  const response = await get('/categories');
  if (!response.ok) throw new Error(`/categories answered ${response.status}`);
  return categoryListSchema.parse(await response.json()).items;
}

/** Every product that matches, following the API's pages to the end. */
export async function fetchProducts(filter: {
  category?: string;
  exclude?: string[];
}): Promise<ProductList['items']> {
  const items: ProductList['items'] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: '50' });
    if (filter.category) query.set('category', filter.category);
    if (filter.exclude?.length) query.set('exclude', filter.exclude.join(','));
    if (cursor) query.set('cursor', cursor);
    const response = await get(`/products?${query}`);
    if (!response.ok) throw new Error(`/products answered ${response.status}`);
    const page = productListSchema.parse(await response.json());
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

/** Null when no product on sale has this slug. */
export async function fetchProduct(slug: string): Promise<ProductDetail | null> {
  const response = await get(`/products/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`/products/${slug} answered ${response.status}`);
  return productDetailSchema.parse(await response.json());
}
