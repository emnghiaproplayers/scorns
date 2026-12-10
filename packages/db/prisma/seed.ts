import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createPrismaClient } from '../src/index';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required to seed the database');

const prisma = createPrismaClient(connectionString);

// Idempotent: products, rewards and staff accounts arrive with plan step 1.1.
const branch = { name: 'Scorns Da Nang', address: 'Da Nang, Vietnam' };
await prisma.branch.upsert({
  where: { slug: 'da-nang' },
  create: { slug: 'da-nang', ...branch },
  update: branch,
});
await prisma.$disconnect();
console.log('Seed complete');
