// Creates one account per staff role. Safe to run again: existing accounts are left as they are.
import { createPrismaClient } from '@scorns/db';
import { STAFF_ROLES } from '@scorns/shared/auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { z } from 'zod';
import { createAuth } from '../src/services/auth-service';

const settings = z
  .object({
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    SEED_ADMIN_EMAIL: z.email(),
    SEED_STAFF_PASSWORD: z.string().min(10),
  })
  .parse(process.env);

const prisma = createPrismaClient(settings.DATABASE_URL);
const auth = createAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  secret: settings.BETTER_AUTH_SECRET,
  baseURL: settings.BETTER_AUTH_URL,
});

const names = {
  ADMIN: 'Quản trị viên',
  COUNTER_STAFF: 'Nhân viên quầy',
  BAKER: 'Thợ bếp',
  SHIPPER: 'Shipper',
};
const emails = {
  ADMIN: settings.SEED_ADMIN_EMAIL.toLowerCase(),
  COUNTER_STAFF: 'counter@scorns.local',
  BAKER: 'baker@scorns.local',
  SHIPPER: 'shipper@scorns.local',
};

const branch = await prisma.branch.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });

for (const role of STAFF_ROLES) {
  const email = emails[role];
  if (await prisma.user.findUnique({ where: { email } })) {
    console.log(`kept     ${email}`);
    continue;
  }
  await auth.api.createUser({
    body: {
      email,
      password: settings.SEED_STAFF_PASSWORD,
      name: names[role],
      role,
      data: { branchId: branch.id, emailVerified: true },
    },
  });
  console.log(`created  ${email} (${role})`);
}

await prisma.$disconnect();
