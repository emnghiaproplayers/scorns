import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { type ApiSources, createRoutes } from '@scorns/shared/api';
import { STAFF_ROLES } from '@scorns/shared/auth';
import type { OtpMessage } from '@scorns/shared/dev';
import { cors } from 'hono/cors';
import { requireRole } from './middleware/require-role';
import type { PaymentWebhook } from './services/payment-service';
import { AppError } from './utils/errors';
import { logger } from './utils/logger';
import { sameSecret } from './utils/secret';

export type AppDependencies = Pick<
  ApiSources,
  | 'checkDatabase'
  | 'catalog'
  | 'adminCatalog'
  | 'adminBakes'
  | 'adminOrders'
  | 'orders'
  | 'oven'
  | 'delivery'
  | 'shipping'
  | 'createShipper'
  | 'store'
  | 'staff'
  | 'dashboard'
  | 'costing'
  | 'ingredients'
  | 'recipes'
  | 'currentUser'
  | 'updateProfile'
> & {
  /** Better Auth: sign-in, sign-out and the OAuth callbacks. */
  authHandler: (request: Request) => Promise<Response>;
  /** Browser origins allowed to call the API directly. The website goes through its own proxy. */
  webOrigins?: string[];
  /** Set on demo deployments only. Without it every /dev route answers 404. */
  devTools?: { otpInbox: () => OtpMessage[]; openToAll: boolean };
  /** Payment notifications from SePay. Missing until payments are configured. */
  paymentWebhook?: PaymentWebhook;
  /** Scheduled jobs. Without a secret the endpoint answers 503, so it can never be open by mistake. */
  jobs?: { secret?: string; sweepHolds: () => Promise<number> };
};

export function createApp({
  checkDatabase,
  catalog,
  adminCatalog,
  adminBakes,
  adminOrders,
  orders,
  oven,
  delivery,
  shipping,
  createShipper,
  store,
  staff,
  dashboard,
  costing,
  ingredients,
  recipes,
  currentUser,
  updateProfile,
  authHandler,
  webOrigins = [],
  devTools,
  paymentWebhook,
  jobs,
}: AppDependencies) {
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

  app.on(['GET', 'POST'], '/api/auth/*', (context) => authHandler(context.req.raw));
  // Outside the typed routes: the signature covers the exact bytes SePay sent.
  app.post('/webhooks/sepay', async (context) => {
    if (!paymentWebhook) {
      throw new AppError('PAYMENTS_OFF', 503, 'Payments are not configured');
    }
    const outcome = await paymentWebhook(context.req.raw.headers, await context.req.text());
    logger.info({ outcome }, 'payment webhook');
    // SePay treats exactly this answer as delivered and stops retrying.
    return context.json({ success: true }, 200);
  });
  // Called on a schedule by GitHub Actions; the shared secret is the only way in.
  app.post('/internal/jobs/sweep', async (context) => {
    if (!jobs?.secret) throw new AppError('JOBS_OFF', 503, 'Scheduled jobs are not configured');
    const bearer = context.req.header('authorization')?.replace(/^Bearer /, '') ?? '';
    if (!sameSecret(bearer, jobs.secret)) {
      throw new AppError('UNAUTHENTICATED', 401, 'The job secret is not valid');
    }
    const expired = await jobs.sweepHolds();
    logger.info({ expired }, 'hold sweep');
    return context.json({ expired }, 200);
  });
  // Registered before the routes, so nothing under /admin can be added without the check.
  app.use('/admin/*', requireRole(currentUser, STAFF_ROLES));
  // Managing the catalogue is the admin's job; the staff guard above only checks for any staff role.
  const adminOnly = requireRole(currentUser, ['ADMIN']);
  for (const path of [
    '/admin/products',
    '/admin/products/*',
    '/admin/categories',
    '/admin/categories/*',
    '/admin/uploads/*',
    '/admin/settings',
    '/admin/staff',
    '/admin/staff/*',
    '/admin/dashboard',
    '/admin/costing',
    '/admin/ingredients',
    '/admin/ingredients/*',
  ]) {
    app.use(path, adminOnly);
  }
  // Planning the oven is for the people who bake: the admin and bakers.
  const bakers = requireRole(currentUser, ['ADMIN', 'BAKER']);
  for (const path of ['/admin/bakes', '/admin/bakes/*']) app.use(path, bakers);
  // Bakers read recipes; only the admin writes them.
  for (const path of ['/admin/recipes', '/admin/recipes/*']) app.use(path, bakers);
  app.on('PUT', '/admin/recipes/*', adminOnly);
  // The order board is for the counter and the admin.
  const counter = requireRole(currentUser, ['ADMIN', 'COUNTER_STAFF']);
  for (const path of ['/admin/orders', '/admin/orders/*']) app.use(path, counter);
  // Handing out deliveries is the counter's job too; prices and shipper accounts are the admin's.
  for (const path of ['/admin/delivery', '/admin/delivery/*']) app.use(path, counter);
  for (const path of ['/admin/delivery/zones', '/admin/shippers']) app.use(path, adminOnly);
  app.use('/shipper/*', requireRole(currentUser, ['SHIPPER', 'ADMIN']));
  if (!devTools?.openToAll) {
    app.use('/dev/*', (context, next) => {
      if (!devTools) throw new AppError('NOT_FOUND', 404, 'Route not found');
      return adminOnly(context, next);
    });
  }

  app.route(
    '/',
    createRoutes({
      checkDatabase,
      catalog,
      adminCatalog,
      adminBakes,
      adminOrders,
      orders,
      oven,
      delivery,
      shipping,
      createShipper,
      store,
      staff,
      dashboard,
      costing,
      ingredients,
      recipes,
      currentUser,
      updateProfile,
      otpInbox: devTools?.otpInbox,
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
