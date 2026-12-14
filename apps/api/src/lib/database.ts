import { createPrismaClient } from '@scorns/db';
import type { ApiSources } from '@scorns/shared/api';
import type { Health } from '@scorns/shared/health';
import { createCatalogRepository } from '../modules/catalog/repository';
import { createCatalogService } from '../modules/catalog/service';
import { env } from './env';
import { AppError } from './errors';
import { logger } from './logger';

export const prisma = env.DATABASE_URL ? createPrismaClient(env.DATABASE_URL) : null;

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

const unavailable = async (): Promise<never> => {
  throw new AppError('DATABASE_UNAVAILABLE', 503, 'No database is configured');
};

export const catalog: ApiSources['catalog'] = prisma
  ? createCatalogService(createCatalogRepository(prisma))
  : { listCategories: unavailable, listProducts: unavailable, findProduct: unavailable };
