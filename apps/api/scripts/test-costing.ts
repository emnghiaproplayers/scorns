// Proves on a real Postgres that the margin report's SQL and recipeCost() give the same numbers for
// every recipe in the database. Reads only. Run by hand: `pnpm --filter api test:costing`.
import assert from 'node:assert/strict';
import { createPrismaClient } from '@scorns/db';
import { recipeCost } from '@scorns/domain/costing';
import { createCostingRepository } from '../src/repositories/costing-repository';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = createPrismaClient(url);

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001, `${a} is not ${b}`);
const repository = createCostingRepository(prisma);
const rows = await repository.costs();
assert.ok(rows.length > 0, 'No recipe to compare: seed the database first');
const prices = new Map(
  (await repository.ingredients()).flatMap(({ id, prices: [price] }) =>
    price ? [[id, price] as const] : [],
  ),
);
for (const row of rows) {
  const recipe = await prisma.recipe.findUniqueOrThrow({
    where: { productId: row.productId },
    include: { items: true },
  });
  const cost = recipeCost(recipe, prices);
  close(row.unitCostVnd, cost.unitCostVnd);
  const shares = row.shares as Record<string, number>;
  for (const line of cost.lines) {
    close(shares[line.ingredientId] ?? Number.NaN, line.costVnd / recipe.yieldQty);
  }
}
console.log(`SQL and TypeScript agree on ${rows.length} recipe(s)`);
await prisma.$disconnect();
