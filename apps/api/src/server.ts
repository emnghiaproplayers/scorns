import type { Server as HttpServer } from 'node:http';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { authHandler, currentUser, devTools, updateProfile } from './lib/auth';
import { catalog, checkDatabase } from './lib/database';
import { env } from './lib/env';
import { logger } from './lib/logger';
import { createRealtimeServer } from './realtime/server';

const app = createApp({
  checkDatabase,
  catalog,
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
