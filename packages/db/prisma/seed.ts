import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createPrismaClient } from '../src/index';
import {
  branch,
  categories,
  deliveryZones,
  ingredients,
  products,
  reheatGuides,
  sampleRecipe,
  storeSettings,
} from './seed-data';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required to seed the database');

const prisma = createPrismaClient(connectionString);

// Idempotent and non-destructive: rows are created when missing and never overwritten, because this
// runs on every deploy and must not undo what the admin edits in the admin screens.
const { openingHours } = branch;
let shop = await prisma.branch.upsert({
  where: { slug: branch.slug },
  create: branch,
  update: {},
});
if (shop.openingHours === null) {
  shop = await prisma.branch.update({ where: { id: shop.id }, data: { openingHours } });
}

if (shop.lat === null || shop.lng === null) {
  shop = await prisma.branch.update({
    where: { id: shop.id },
    data: { lat: branch.lat, lng: branch.lng },
  });
}

// Delivery rings: only when the shop has none, so the admin's own prices are never overwritten.
if ((await prisma.deliveryZone.count({ where: { branchId: shop.id } })) === 0) {
  await prisma.deliveryZone.createMany({
    data: deliveryZones.map((zone) => ({ ...zone, branchId: shop.id })),
  });
}

for (const [key, value] of Object.entries(storeSettings)) {
  await prisma.storeSetting.upsert({
    where: { branchId_key: { branchId: shop.id, key } },
    create: { branchId: shop.id, key, value },
    update: {},
  });
}

// Sample ingredients: only when there are none, so renamed or re-priced ones are never brought back.
if ((await prisma.ingredient.count()) === 0) {
  for (const [vi, en, unit, packPriceVnd, packSize] of ingredients) {
    await prisma.ingredient.create({
      data: {
        name: { vi, en },
        unit,
        prices: { create: { packPriceVnd, packSize, effectiveFrom: new Date('2026-12-01') } },
      },
    });
  }
}

const categoryIds = new Map<string, string>();
for (const [sortOrder, category] of categories.entries()) {
  const row = await prisma.category.upsert({
    where: { slug: category.slug },
    create: { ...category, sortOrder },
    update: {},
  });
  categoryIds.set(category.slug, row.id);
}

const productIds = new Map<string, string>();
for (const { category, ...data } of products) {
  const categoryId = categoryIds.get(category);
  if (!categoryId) throw new Error(`Unknown category "${category}" for ${data.slug}`);
  const row = await prisma.product.upsert({
    where: { slug: data.slug },
    create: { ...data, categoryId },
    update: {},
  });
  productIds.set(data.slug, row.id);
}

for (const { slug, ...guide } of reheatGuides) {
  const productId = productIds.get(slug);
  if (!productId) throw new Error(`Unknown product "${slug}" in reheat guides`);
  await prisma.reheatGuide.upsert({
    where: { productId_device: { productId, device: guide.device } },
    create: { ...guide, productId },
    update: {},
  });
}

const counts = {
  branches: await prisma.branch.count(),
  settings: await prisma.storeSetting.count(),
  categories: await prisma.category.count(),
  products: await prisma.product.count(),
  reheatGuides: await prisma.reheatGuide.count(),
};
// A sample recipe, only while there is none at all and every ingredient it names still exists.
if ((await prisma.recipe.count()) === 0) {
  const product = await prisma.product.findUnique({ where: { slug: sampleRecipe.productSlug } });
  const stock = await prisma.ingredient.findMany({ select: { id: true, name: true } });
  const idByName = new Map(stock.map((row) => [(row.name as { en: string }).en, row.id]));
  const items = sampleRecipe.items.flatMap(([name, quantity, wastePercent], position) => {
    const ingredientId = idByName.get(name);
    return ingredientId ? [{ ingredientId, quantity, wastePercent, position }] : [];
  });
  if (product && items.length === sampleRecipe.items.length) {
    const { yieldQty, packagingCostVnd } = sampleRecipe;
    await prisma.recipe.create({
      data: { productId: product.id, yieldQty, packagingCostVnd, items: { create: items } },
    });
  }
}

await prisma.$disconnect();
console.log('Seed complete', counts);
