import type { Me } from '@scorns/shared/auth';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { DeliveryRepository } from './repositories/delivery-repository';
import { createDeliveryService } from './services/delivery-service';

const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

const zones = [
  { fromKm: 0, toKm: 3, feeVnd: 15_000 },
  { fromKm: 3, toKm: 7, feeVnd: 25_000 },
  { fromKm: 7, toKm: 12, feeVnd: 40_000 },
];

function setup(shop: Awaited<ReturnType<DeliveryRepository['shopAndZones']>>) {
  const app = createApp({
    currentUser: async () => null as Me | null,
    updateProfile: async () => {},
    authHandler: async () => new Response('auth'),
    checkDatabase: async () => 'not_configured',
    catalog: {
      listCategories: async () => [],
      listProducts: async () => ({ items: [], nextCursor: null }),
      findProduct: async () => null,
    },
    adminCatalog: {
      listProducts: unavailable,
      createProduct: unavailable,
      updateProduct: unavailable,
      createCategory: unavailable,
      updateCategory: unavailable,
      signImageUpload: () => {
        throw new Error('not used in this test');
      },
    },
    adminBakes: { list: unavailable, create: unavailable, update: unavailable, act: unavailable },
    adminOrders: { list: unavailable, get: unavailable, act: unavailable },
    orders: { create: unavailable, get: unavailable, list: unavailable, vouchers: unavailable },
    delivery: createDeliveryService({ shopAndZones: async () => shop }),
  });
  return (point: unknown) =>
    app.request('/delivery/quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(point),
    });
}

const shop = { id: 'b1', lat: 16.0544, lng: 108.2022, zones };

describe('POST /delivery/quote', () => {
  it('prices a point inside the rings', async () => {
    const response = await setup(shop)({ lat: 16.0611, lng: 108.2278 });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      deliverable: true,
      feeVnd: 15_000,
      distanceKm: 2.8,
      maxKm: 12,
    });
  });

  it('says no to Hoi An and gives no fee', async () => {
    const response = await setup(shop)({ lat: 15.8801, lng: 108.338 });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ deliverable: false, feeVnd: null, zone: null });
  });

  it('refuses a point that is not on the earth', async () => {
    expect((await setup(shop)({ lat: 200, lng: 0 })).status).toBe(400);
    expect((await setup(shop)({ lat: 'x' })).status).toBe(400);
  });

  it('answers 503 until the shop has a place and rings', async () => {
    expect((await setup({ ...shop, lat: null })({ lat: 16, lng: 108 })).status).toBe(503);
    expect((await setup({ ...shop, zones: [] })({ lat: 16, lng: 108 })).status).toBe(503);
    expect((await setup(null)({ lat: 16, lng: 108 })).status).toBe(503);
  });
});
