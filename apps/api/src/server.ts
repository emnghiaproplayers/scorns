import type { Server as HttpServer } from 'node:http';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import {
  authHandler,
  createShipper,
  createStaffAccount,
  currentUser,
  devTools,
  updateProfile,
} from './config/auth';
import {
  adminBakes,
  adminCatalog,
  adminOrders,
  catalog,
  checkDatabase,
  costing,
  createWebhook,
  dashboard,
  delivery,
  hooks,
  ingredients,
  orders,
  orderWatch,
  oven,
  recipes,
  shipping,
  staffService,
  store,
  sweepHolds,
} from './config/database';
import { env } from './config/env';
import { createRealtimeServer } from './realtime/server';
import { logger } from './utils/logger';

// The realtime server needs the HTTP server, which needs the app: join them with this late binding.
let realtime: ReturnType<typeof createRealtimeServer> | undefined;

const app = createApp({
  paymentWebhook: createWebhook((orderId) => realtime?.paymentReceived(orderId)),
  checkDatabase,
  jobs: { secret: env.JOB_SECRET, sweepHolds },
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
  staff: createStaffAccount ? staffService(createStaffAccount) : undefined,
  costing,
  dashboard,
  ingredients,
  recipes,
  currentUser,
  updateProfile,
  authHandler,
  webOrigins: env.WEB_ORIGIN,
  devTools,
});

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  logger.info({ port }, 'api listening');
});

realtime = createRealtimeServer(server as HttpServer, env.WEB_ORIGIN, orderWatch);
hooks.onExpired = (orderId) => realtime?.orderExpired(orderId);
hooks.onStaffChange = (orderId, status) => realtime?.staffChanged(orderId, status);
hooks.onStock = (branchId, event) => realtime?.stockChanged(branchId, event);
