import { availableQty, isOverdue } from '@scorns/domain/bake-batch';
import { type Clock, now } from '@scorns/domain/clock';
import { vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { productDetailSchema } from '@scorns/shared/bakes';
import { categorySchema, productSchema } from '@scorns/shared/catalog';
import type { BakeRepository } from '../repositories/bake-repository';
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

export function createCatalogService(
  repository: CatalogRepository,
  bakes: Pick<BakeRepository, 'onSaleForProduct'>,
  clock: Clock = now,
): ApiSources['catalog'] {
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
      if (!row) return null;
      // Today's batches that are coming or on the shelf, with how many portions are free.
      const at = clock();
      const { start, end } = vnDayRange(at);
      const onSale = await bakes.onSaleForProduct(row.id, start, end);
      const batches = onSale
        .filter((batch) => !isOverdue(batch, at))
        .map((batch) => ({
          id: batch.id,
          scheduledOutAt: batch.scheduledOutAt.toISOString(),
          publicReserveFrom: batch.publicReserveFrom.toISOString(),
          status: batch.status,
          available: availableQty(batch),
        }));
      return productDetailSchema.parse({ ...toProduct(row), batches });
    },
  };
}
