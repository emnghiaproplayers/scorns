import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { type ApiSources, createRoutes } from '@scorns/shared/api';
import { cors } from 'hono/cors';
import { AppError } from './lib/errors';
import { logger } from './lib/logger';

export type AppDependencies = Pick<ApiSources, 'checkDatabase' | 'catalog'> & {
  /** Browser origins allowed to call the API directly. The website goes through its own proxy. */
  webOrigins?: string[];
};

export function createApp({ checkDatabase, catalog, webOrigins = [] }: AppDependencies) {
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

  app.use(cors({ origin: webOrigins }));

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

  app.route(
    '/',
    createRoutes({
      checkDatabase,
      catalog,
      appVersion: () => process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'dev',
      uptimeSeconds: () => Math.floor(process.uptime()),
    }),
  );
  app.doc('/openapi.json', { openapi: '3.1.0', info: { title: 'Scorns API', version: '0.1.0' } });
  app.get(
    '/docs',
    // Keep the page to our own API: no vendor toolbar, promotions or usage reporting.
    Scalar({
      url: '/openapi.json',
      pageTitle: 'Scorns API',
      showDeveloperTools: 'never',
      telemetry: false,
      agent: { disabled: true },
    }),
  );

  return app;
}
