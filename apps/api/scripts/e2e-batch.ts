// Test data for the browser tests: one open batch of a hot product, and its removal afterwards.
// Run against the development database only:
//   create [PLANNED|BAKING]   one batch (default BAKING)
//   clean <batchId> [+84phone]   remove it, its orders and the phone account
//   voucher +84phone value     give that phone account a voucher
//   baker                      a throwaway baker account; prints its email and password
//   clean-baker                remove it
//   admin                      a throwaway admin account; prints its email and password
//   clean-admin                remove it and the throwaway shipper the test made with it
//   office                     a second admin, for the back-office spec
//   clean-office               remove it and the staff accounts that spec made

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
const ADMIN_EMAIL = 'e2e-admin@test.invalid';
const SHIPPER_EMAIL = 'e2e-shipper@test.invalid';
const OFFICE_EMAIL = 'e2e-office@test.invalid';
const STAFF_PREFIX = 'e2e-staff-';

/** Replaces any leftover account with a fresh one and prints how to sign in to it. */
async function makeStaff(email: string, name: string, role: 'BAKER' | 'ADMIN') {
  const auth = createAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET ?? '',
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  });
  await prisma.user.deleteMany({ where: { email } });
  const branch = await prisma.branch.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  const password = randomBytes(12).toString('base64url');
  await auth.api.createUser({
    body: {
      email,
      password,
      name,
      role,
      data: { branchId: branch.id, emailVerified: true },
    },
  });
  console.log(JSON.stringify({ email, password }));
}

if (action === 'baker') {
  await makeStaff(BAKER_EMAIL, 'Thợ bếp thử', 'BAKER');
} else if (action === 'admin') {
  await prisma.user.deleteMany({ where: { email: SHIPPER_EMAIL } });
  await makeStaff(ADMIN_EMAIL, 'Quản trị thử', 'ADMIN');
} else if (action === 'clean-admin') {
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN_EMAIL, SHIPPER_EMAIL] } } });
} else if (action === 'office') {
  await makeStaff(OFFICE_EMAIL, 'Quản trị thử hai', 'ADMIN');
} else if (action === 'clean-office') {
  const made = { name: { path: ['vi'], string_starts_with: 'Thử nguyên liệu' } };
  const ids = (await prisma.ingredient.findMany({ where: made, select: { id: true } })).map(
    (row) => row.id,
  );
  await prisma.auditLog.deleteMany({ where: { entity: 'ingredient', entityId: { in: ids } } });
  // Recipes written with a test ingredient go first: they would keep it from being removed.
  const recipes = await prisma.recipe.findMany({
    where: { items: { some: { ingredientId: { in: ids } } } },
    select: { id: true, productId: true },
  });
  await prisma.auditLog.deleteMany({
    where: { entity: 'recipe', entityId: { in: recipes.map((row) => row.productId) } },
  });
  await prisma.recipe.deleteMany({ where: { id: { in: recipes.map((row) => row.id) } } });
  await prisma.ingredient.deleteMany({ where: { id: { in: ids } } });
  await prisma.user.deleteMany({
    where: { OR: [{ email: OFFICE_EMAIL }, { email: { startsWith: STAFF_PREFIX } }] },
  });
} else if (action === 'clean-baker') {
  await prisma.user.deleteMany({ where: { email: BAKER_EMAIL } });
} else if (action === 'voucher' && batchId) {
  // Here the first argument is the phone of the account that gets a voucher worth `phone` VND.
  const user = await prisma.user.findFirstOrThrow({ where: { phoneNumber: batchId } });
  await prisma.voucher.create({
    data: {
      code: `E2E${Date.now()}`,
      userId: user.id,
      valueVnd: Number(phone),
      expiresAt: new Date(Date.now() + 86_400_000),
    },
  });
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
  const orders = { items: { some: { bakeBatchId: batchId } } };
  // A paid order keeps its payment and any voucher from being removed by accident: remove them first.
  await prisma.payment.deleteMany({ where: { order: orders } });
  await prisma.order.updateMany({ where: orders, data: { usedVoucherId: null } });
  await prisma.voucher.deleteMany({
    where: { OR: [{ sourceOrder: orders }, ...(phone ? [{ user: { phoneNumber: phone } }] : [])] },
  });
  await prisma.order.deleteMany({ where: orders });
  await prisma.bakeBatch.deleteMany({ where: { id: batchId } });
  if (phone) await prisma.user.deleteMany({ where: { phoneNumber: phone } });
} else {
  throw new Error('usage: e2e-batch.ts create | clean <batchId> [+84phone]');
}
await prisma.$disconnect();
