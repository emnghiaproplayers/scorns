// Test data for the browser tests: one open batch of a hot product, and its removal afterwards.
// Run against the development database only:
//   create [PLANNED|BAKING]   one batch (default BAKING)
//   clean <batchId> [+84phone]   remove it, its orders and the phone account
//   baker                      a throwaway baker account; prints its email and password
//   clean-baker                remove it

import { randomBytes } from 'node:crypto';
import { createPrismaClient } from '@scorns/db';
import { formatVnTime } from '@scorns/domain/time';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { createAuth } from '../src/services/auth-service';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = createPrismaClient(url);
const [action, batchId = '', phone = ''] = process.argv.slice(2);

const BAKER_EMAIL = 'e2e-baker@test.invalid';

if (action === 'baker') {
  const auth = createAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET ?? '',
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  });
  await prisma.user.deleteMany({ where: { email: BAKER_EMAIL } });
  const branch = await prisma.branch.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  const password = randomBytes(12).toString('base64url');
  await auth.api.createUser({
    body: {
      email: BAKER_EMAIL,
      password,
      name: 'Thợ bếp thử',
      role: 'BAKER',
      data: { branchId: branch.id, emailVerified: true },
    },
  });
  console.log(JSON.stringify({ email: BAKER_EMAIL, password }));
} else if (action === 'clean-baker') {
  await prisma.user.deleteMany({ where: { email: BAKER_EMAIL } });
} else if (action === 'create') {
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
      status: batchId === 'PLANNED' ? 'PLANNED' : 'BAKING',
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
