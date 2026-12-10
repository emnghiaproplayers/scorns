import { OpenAPIHono } from '@hono/zod-openapi';
import type { Health } from '@scorns/shared/health';
import { AppError } from './lib/errors';
import { logger } from './lib/logger';
import { healthRoutes } from './modules/health/routes';

export type AppDependencies = {
  checkDatabase: () => Promise<Health['database']>;
};

export function createApp({ checkDatabase }: AppDependencies) {
  const app = new OpenAPIHono();

  app.use(async (context, next) => {
    const startedAt = Date.now();
    await next();
    // Path only: query strings may carry personal data.
    logger.info(
      {
        method: context.req.method,
        path: context.req.path,
        status: context.res.status,
        durationMs: Date.now() - startedAt,
      },
      'request',
    );
  });

  app.onError((error, context) => {
    if (error instanceof AppError) {
      return context.json(
        { error: { code: error.code, message: error.message } },
        error.httpStatus,
      );
    }
    logger.error({ error }, 'unhandled error');
    return context.json({ error: { code: 'INTERNAL', message: 'Internal server error' } }, 500);
  });

  app.notFound((context) =>
    context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404),
  );

  app.route('/', healthRoutes(checkDatabase));
  app.doc('/openapi.json', { openapi: '3.1.0', info: { title: 'Scorns API', version: '0.1.0' } });

  return app;
}
