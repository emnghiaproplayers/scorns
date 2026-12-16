import type { PrismaClient } from '@scorns/db';
import type { ProductQuery } from '@scorns/shared/catalog';

const productInclude = {
  category: { select: { slug: true } },
  images: { select: { url: true }, orderBy: { sortOrder: 'asc' } },
  reheatGuides: true,
} as const;

/** Database reads for the public catalog. Only products that are on sale are returned. */
export function createCatalogRepository(prisma: PrismaClient) {
  return {
    categories: () => prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),

    /** One row more than asked for, so the caller can tell whether there is a next page. */
    products: ({ category, exclude, cursor, limit }: ProductQuery) =>
      prisma.product.findMany({
        where: {
          isActive: true,
          ...(category ? { category: { slug: category } } : {}),
          ...(exclude.length > 0 ? { NOT: { allergens: { hasSome: exclude } } } : {}),
          ...(cursor ? { slug: { gt: cursor } } : {}),
        },
        include: productInclude,
        orderBy: { slug: 'asc' },
        take: limit + 1,
      }),

    product: (slug: string) =>
      prisma.product.findFirst({ where: { slug, isActive: true }, include: productInclude }),
  };
}

export type CatalogRepository = ReturnType<typeof createCatalogRepository>;
