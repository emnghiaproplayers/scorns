import type { Server as HttpServer } from 'node:http';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { authHandler, currentUser, devTools, updateProfile } from './config/auth';
import { adminBakes, adminCatalog, catalog, checkDatabase, orders } from './config/database';
import { env } from './config/env';
import { createRealtimeServer } from './realtime/server';
import { logger } from './utils/logger';

const app = createApp({
  checkDatabase,
  catalog,
  adminCatalog,
  adminBakes,
  orders,
  currentUser,
  updateProfile,
  authHandler,
  webOrigins: env.WEB_ORIGIN,
  devTools,
});

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  logger.info({ port }, 'api listening');
});

createRealtimeServer(server as HttpServer, env.WEB_ORIGIN);
