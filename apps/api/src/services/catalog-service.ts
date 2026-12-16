import type { ApiSources } from '@scorns/shared/api';
import { categorySchema, productSchema } from '@scorns/shared/catalog';
import type { CatalogRepository } from '../repositories/catalog-repository';

type ProductRow = Awaited<ReturnType<CatalogRepository['products']>>[number];

/** Database rows become the public shape; JSON columns are checked on the way out. */
function toProduct({ category, images, reheatGuides, ...row }: ProductRow) {
  return productSchema.parse({
    ...row,
    categorySlug: category.slug,
    imageUrls: images.map((image) => image.url),
    reheat: reheatGuides,
  });
}

export function createCatalogService(repository: CatalogRepository): ApiSources['catalog'] {
  return {
    async listCategories() {
      const rows = await repository.categories();
      return rows.map((row) => categorySchema.parse(row));
    },

    async listProducts(query) {
      const rows = await repository.products(query);
      const page = rows.slice(0, query.limit);
      return {
        items: page.map(toProduct),
        nextCursor: rows.length > query.limit ? (page.at(-1)?.slug ?? null) : null,
      };
    },

    async findProduct(slug) {
      const row = await repository.product(slug);
      return row ? toProduct(row) : null;
    },
  };
}
