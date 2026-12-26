import { priceChangeAudit } from '@scorns/domain/audit';
import type { ApiSources } from '@scorns/shared/api';
import { adminProductSchema, categorySchema } from '@scorns/shared/catalog';
import { pageWindow } from '@scorns/shared/pages';
import type { AdminCatalogRepository } from '../repositories/admin-catalog-repository';
import { AppError } from '../utils/errors';

type ProductRow = NonNullable<Awaited<ReturnType<AdminCatalogRepository['product']>>>;

function toAdminProduct({ category, images, reheatGuides, ...row }: ProductRow) {
  return adminProductSchema.parse({
    ...row,
    categorySlug: category.slug,
    imageUrls: images.map((image) => image.url),
    reheat: reheatGuides,
  });
}

export function createAdminCatalogService(
  repository: AdminCatalogRepository,
  signImageUpload: ApiSources['adminCatalog']['signImageUpload'],
): ApiSources['adminCatalog'] {
  return {
    async listProducts(query) {
      const { rows, total } = await repository.products(pageWindow(query));
      return { items: rows.map(toAdminProduct), total };
    },

    async createProduct(_actorId, input) {
      return toAdminProduct(await repository.createProduct(input));
    },

    async updateProduct(actorId, id, input) {
      const existing = await repository.product(id);
      if (!existing) throw new AppError('NOT_FOUND', 404, 'Product not found');
      const entry =
        input.priceVnd === undefined ? null : priceChangeAudit(existing.priceVnd, input.priceVnd);
      const saved = await repository.updateProduct(id, input, entry ? { actorId, entry } : null);
      return toAdminProduct(saved);
    },

    async createCategory(input) {
      return categorySchema.parse(await repository.createCategory(input));
    },

    async updateCategory(id, input) {
      return categorySchema.parse(await repository.updateCategory(id, input));
    },

    signImageUpload,
  };
}
