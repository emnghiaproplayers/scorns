import { randomBytes } from 'node:crypto';
import { createPrismaClient } from '@scorns/db';
import { availableQty } from '@scorns/domain/bake-batch';
import { HOLD_MINUTES } from '@scorns/domain/order';
import type { ApiSources } from '@scorns/shared/api';
import type { Health } from '@scorns/shared/health';
import { createCloudinarySigner } from '../adapters/cloudinary-signer';
import { createSepayProvider } from '../adapters/sepay-provider';
import { createOrderWatch } from '../realtime/order-watch';
import { createAdminCatalogRepository } from '../repositories/admin-catalog-repository';
import { createAdminOrderRepository } from '../repositories/admin-order-repository';
import { createBakeRepository } from '../repositories/bake-repository';
import { createCatalogRepository } from '../repositories/catalog-repository';
import { createCostingRepository } from '../repositories/costing-repository';
import { createDashboardRepository } from '../repositories/dashboard-repository';
import { createDeliveryRepository } from '../repositories/delivery-repository';
import { createIngredientRepository } from '../repositories/ingredient-repository';
import { createOrderRepository } from '../repositories/order-repository';
import { createPaymentRepository } from '../repositories/payment-repository';
import { createRecipeRepository } from '../repositories/recipe-repository';
import { createShippingRepository } from '../repositories/shipping-repository';
import { createStaffRepository } from '../repositories/staff-repository';
import { createStoreRepository } from '../repositories/store-repository';
import { createAdminCatalogService } from '../services/admin-catalog-service';
import { createAdminOrderService } from '../services/admin-order-service';
import { createBakeService } from '../services/bake-service';
import { createCatalogService } from '../services/catalog-service';
import { createCostingService } from '../services/costing-service';
import { createDashboardService } from '../services/dashboard-service';
import { createDeliveryService } from '../services/delivery-service';
import { createIngredientService } from '../services/ingredient-service';
import { createHoldSweep, createOrderService } from '../services/order-service';
import { createOvenService } from '../services/oven-service';
import { createPaymentWebhook } from '../services/payment-service';
import { createRecipeService } from '../services/recipe-service';
import { createShippingService } from '../services/shipping-service';
import { createStaffService } from '../services/staff-service';
import { createStoreService } from '../services/store-service';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { env } from './env';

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
  ? createCatalogService(createCatalogRepository(prisma), createBakeRepository(prisma))
  : { listCategories: unavailable, listProducts: unavailable, findProduct: unavailable };

const signImageUpload = createCloudinarySigner({
  cloudName: env.CLOUDINARY_CLOUD_NAME,
  apiKey: env.CLOUDINARY_API_KEY,
  apiSecret: env.CLOUDINARY_API_SECRET,
});

export const adminCatalog: ApiSources['adminCatalog'] = prisma
  ? createAdminCatalogService(createAdminCatalogRepository(prisma), signImageUpload)
  : {
      listProducts: unavailable,
      createProduct: unavailable,
      updateProduct: unavailable,
      createCategory: unavailable,
      updateCategory: unavailable,
      signImageUpload,
    };

export const adminBakes: ApiSources['adminBakes'] = prisma
  ? createBakeService(createBakeRepository(prisma), undefined, (id) => void publishStock([id]))
  : { list: unavailable, create: unavailable, update: unavailable, act: unavailable };

export const paymentProvider =
  env.SEPAY_WEBHOOK_SECRET && env.SEPAY_BANK_ACCOUNT && env.SEPAY_BANK_CODE
    ? createSepayProvider({
        webhookSecret: env.SEPAY_WEBHOOK_SECRET,
        accountNumber: env.SEPAY_BANK_ACCOUNT,
        bankCode: env.SEPAY_BANK_CODE,
      })
    : null;

export const orderWatch = createOrderWatch(
  env.BETTER_AUTH_SECRET ?? randomBytes(32).toString('hex'),
);

/** Set by server.ts once the realtime server exists. */
export const hooks: {
  onExpired: (orderId: string) => void;
  onStaffChange: (orderId: string, status: string) => void;
  onStock: (
    branchId: string,
    event: { batchId: string; available: number; status: string },
  ) => void;
} = { onExpired: () => {}, onStaffChange: () => {}, onStock: () => {} };

const bakes = prisma ? createBakeRepository(prisma) : null;

/** Tells the oven board the new numbers. The change is saved already, so a failure only logs. */
async function publishStock(batchIds: string[] | Promise<string[]>) {
  if (!bakes) return;
  try {
    for (const batch of await bakes.stock(await batchIds)) {
      const { id: batchId, branchId, status } = batch;
      hooks.onStock(branchId, { batchId, status, available: availableQty(batch) });
    }
  } catch (error) {
    logger.error({ error }, 'could not publish the oven stock');
  }
}
const publishOrder = (orderId: string) => {
  if (bakes) void publishStock(bakes.batchesOfOrder(orderId));
};
const onExpired = (orderId: string) => {
  hooks.onExpired(orderId);
  publishOrder(orderId);
};

export const delivery: ApiSources['delivery'] = prisma
  ? createDeliveryService(createDeliveryRepository(prisma))
  : undefined;

export const store: ApiSources['store'] = prisma
  ? createStoreService(createStoreRepository(prisma))
  : undefined;

export const staffService = (createAccount: Parameters<typeof createStaffService>[1]) =>
  prisma ? createStaffService(createStaffRepository(prisma), createAccount) : undefined;

export const dashboard: ApiSources['dashboard'] = prisma
  ? createDashboardService(createDashboardRepository(prisma))
  : undefined;

export const costing: ApiSources['costing'] = prisma
  ? createCostingService(createCostingRepository(prisma))
  : undefined;

export const recipes: ApiSources['recipes'] = prisma
  ? createRecipeService(createRecipeRepository(prisma))
  : undefined;
export const ingredients: ApiSources['ingredients'] = prisma
  ? createIngredientService(createIngredientRepository(prisma))
  : undefined;

export const orders: ApiSources['orders'] = prisma
  ? createOrderService(createOrderRepository(prisma), undefined, undefined, {
      payment: (order) => paymentProvider?.intent(order) ?? null,
      watchToken: orderWatch.sign,
      onExpired,
      onCreated: publishOrder,
      quoteDelivery: delivery?.quote,
      holdMinutes: async () => (await store?.read())?.holdMinutes ?? HOLD_MINUTES,
    })
  : { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable };

export const adminOrders: ApiSources['adminOrders'] = prisma
  ? createAdminOrderService(
      createAdminOrderRepository(prisma),
      undefined,
      () => orderWatch.signStaff(),
      (orderId, status) => {
        hooks.onStaffChange(orderId, status);
        publishOrder(orderId);
      },
    )
  : { list: unavailable, get: unavailable, act: unavailable };

export const shipping: ApiSources['shipping'] = prisma
  ? createShippingService(createShippingRepository(prisma), undefined, {
      watchToken: () => orderWatch.signStaff(),
      notify: (orderId, status) => {
        hooks.onStaffChange(orderId, status);
        publishOrder(orderId);
      },
    })
  : undefined;

export const sweepHolds = prisma
  ? createHoldSweep(createOrderRepository(prisma), undefined, onExpired)
  : unavailable;

export const oven: ApiSources['oven'] = prisma
  ? createOvenService(createBakeRepository(prisma), sweepHolds)
  : undefined;

/** Undefined until the database and SePay are both configured: the route then answers 503. */
export const createWebhook = (onPaid: (orderId: string) => void) =>
  prisma && paymentProvider
    ? createPaymentWebhook(paymentProvider, createPaymentRepository(prisma), (orderId) => {
        onPaid(orderId);
        // Money that arrives late takes its portions again.
        publishOrder(orderId);
      })
    : undefined;
