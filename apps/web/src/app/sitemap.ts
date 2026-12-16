import type { MetadataRoute } from 'next';
import { fetchProducts } from '@/services/catalog';
import { siteUrl } from '@/utils/site-url';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/menu', '/about', '/policies', '/contact'].map((path) => ({
    url: `${siteUrl}${path}`,
  }));
  // A sitemap without products is still valid, so a sleeping API must not break it.
  const products = await fetchProducts({}).catch(() => []);
  return [...pages, ...products.map((product) => ({ url: `${siteUrl}/menu/${product.slug}` }))];
}
