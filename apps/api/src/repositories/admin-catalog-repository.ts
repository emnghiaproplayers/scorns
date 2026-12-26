import type { PrismaClient } from '@scorns/db';
import type { AuditEntry } from '@scorns/domain/audit';
import type { CategoryInput, CategoryUpdate, ProductInput } from '@scorns/shared/catalog';
import { AppError } from '../utils/errors';

const productInclude = {
  category: { select: { slug: true } },
  images: { select: { url: true }, orderBy: { sortOrder: 'asc' } },
  reheatGuides: true,
} as const;

/** A unique-slug clash is the only database error the admin can fix by typing something else. */
function rethrowConflict(error: unknown): never {
  if (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: string }).code === 'P2002'
  ) {
    throw new AppError('CONFLICT', 409, 'This slug is already used');
  }
  throw error;
}

/** Database access for the admin's catalogue screens. Hidden products are included. */
export function createAdminCatalogRepository(prisma: PrismaClient) {
  const categoryIdBySlug = async (slug: string) => {
    const category = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!category) throw new AppError('NOT_FOUND', 404, 'Category not found');
    return category.id;
  };

  const images = (urls: string[]) => urls.map((url, sortOrder) => ({ url, sortOrder }));
  const guides = (items: NonNullable<ProductInput['reheat']>) =>
    items.map((item) => ({
      device: item.device,
      temperatureC: item.temperatureC,
      durationSec: item.durationSec,
      steps: item.steps,
    }));

  return {
    /** One page, or everything without a window (the bake form picks from all of them). */
    async products(window?: { skip: number; take: number }) {
      const [rows, total] = await prisma.$transaction([
        prisma.product.findMany({
          include: productInclude,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          ...window,
        }),
        prisma.product.count(),
      ]);
      return { rows, total };
    },

    product: (id: string) => prisma.product.findUnique({ where: { id }, include: productInclude }),

    async createProduct(input: ProductInput) {
      const categoryId = await categoryIdBySlug(input.categorySlug);
      try {
        return await prisma.product.create({
          data: {
            slug: input.slug,
            categoryId,
            name: input.name,
            description: input.description,
            priceVnd: input.priceVnd,
            allergens: input.allergens,
            storageNotes: input.storageNotes,
            isActive: input.isActive,
            reservable: input.reservable,
            bakeMinutes: input.bakeMinutes,
            shelfLifeHours: input.shelfLifeHours,
            images: { create: images(input.imageUrls) },
            reheatGuides: { create: guides(input.reheat) },
          },
          include: productInclude,
        });
      } catch (error) {
        return rethrowConflict(error);
      }
    },

    /** The change and its audit line are saved together or not at all. */
    async updateProduct(
      id: string,
      input: Partial<ProductInput>,
      audit: { actorId: string; entry: AuditEntry } | null,
    ) {
      const categoryId = input.categorySlug
        ? await categoryIdBySlug(input.categorySlug)
        : undefined;
      try {
        return await prisma.$transaction(async (tx) => {
          if (input.imageUrls) await tx.productImage.deleteMany({ where: { productId: id } });
          if (input.reheat) await tx.reheatGuide.deleteMany({ where: { productId: id } });
          const product = await tx.product.update({
            where: { id },
            data: {
              slug: input.slug,
              categoryId,
              name: input.name,
              description: input.description,
              priceVnd: input.priceVnd,
              allergens: input.allergens,
              storageNotes: input.storageNotes,
              isActive: input.isActive,
              reservable: input.reservable,
              bakeMinutes: input.bakeMinutes,
              shelfLifeHours: input.shelfLifeHours,
              images: input.imageUrls ? { create: images(input.imageUrls) } : undefined,
              reheatGuides: input.reheat ? { create: guides(input.reheat) } : undefined,
            },
            include: productInclude,
          });
          if (audit) {
            await tx.auditLog.create({
              data: {
                actorId: audit.actorId,
                action: audit.entry.action,
                entity: 'product',
                entityId: id,
                before: audit.entry.before as object,
                after: audit.entry.after as object,
              },
            });
          }
          return product;
        });
      } catch (error) {
        return rethrowConflict(error);
      }
    },

    async createCategory(input: CategoryInput) {
      try {
        return await prisma.category.create({ data: input });
      } catch (error) {
        return rethrowConflict(error);
      }
    },

    async updateCategory(id: string, input: CategoryUpdate) {
      try {
        return await prisma.category.update({ where: { id }, data: input });
      } catch (error) {
        if ((error as { code?: string }).code === 'P2025') {
          throw new AppError('NOT_FOUND', 404, 'Category not found');
        }
        return rethrowConflict(error);
      }
    },
  };
}

export type AdminCatalogRepository = ReturnType<typeof createAdminCatalogRepository>;
