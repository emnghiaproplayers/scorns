import { createPrismaClient } from '@scorns/db';
import type { Health } from '@scorns/shared/health';
import { env } from './env';
import { logger } from './logger';

const prisma = env.DATABASE_URL ? createPrismaClient(env.DATABASE_URL) : null;

export async function checkDatabase(): Promise<Health['database']> {
  if (!prisma) return 'not_configured';
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'up';
  } catch (error) {
    logger.error({ error }, 'database check failed');
    return 'down';
  }
}
