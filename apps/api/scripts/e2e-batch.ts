// Test data for the browser tests: one open batch of a hot product, and its removal afterwards.
// Run against the development database only: `tsx scripts/e2e-batch.ts create` or `clean <id> <phone>`.
import { createPrismaClient } from '@scorns/db';
import { formatVnTime } from '@scorns/domain/time';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = createPrismaClient(url);
const [action, batchId = '', phone = ''] = process.argv.slice(2);

if (action === 'create') {
  const branch = await prisma.branch.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  const product = await prisma.product.findFirstOrThrow({
    where: { slug: 'matcha-croissant', reservable: true },
  });
  const now = Date.now();
  const batch = await prisma.bakeBatch.create({
    data: {
      branchId: branch.id,
      productId: product.id,
      quantity: 10,
      status: 'BAKING',
      scheduledOutAt: new Date(now + (15 + Math.floor(Math.random() * 40)) * 60_000),
      publicReserveFrom: new Date(now - 30 * 60_000),
      earlyReserveFrom: new Date(now - 40 * 60_000),
    },
  });
  // The time as the shop shows it, so the test can pick this batch and not a cached older one.
  const time = formatVnTime(batch.scheduledOutAt);
  console.log(JSON.stringify({ batchId: batch.id, time }));
} else if (action === 'clean' && batchId) {
  await prisma.order.deleteMany({ where: { items: { some: { bakeBatchId: batchId } } } });
  await prisma.bakeBatch.deleteMany({ where: { id: batchId } });
  if (phone) await prisma.user.deleteMany({ where: { phoneNumber: phone } });
} else {
  throw new Error('usage: e2e-batch.ts create | clean <batchId> [+84phone]');
}
await prisma.$disconnect();
