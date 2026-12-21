import type { Me } from '@scorns/shared/auth';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createNoShowSweep } from './services/order-service';

const NOW = new Date('2026-12-21T10:00:00Z');
const unavailable = async (): Promise<never> => {
  throw new Error('not used in this test');
};

describe('createNoShowSweep', () => {
  it('asks the repository for the orders due now and tells the listener about each', async () => {
    const asked: Date[] = [];
    const heard: string[] = [];
    const sweep = createNoShowSweep(
      {
        markNoShows: async (at: Date) => {
          asked.push(at);
          return ['o1', 'o2'];
        },
      },
      () => NOW,
      (id) => heard.push(id),
    );
    expect(await sweep()).toBe(2);
    expect(asked).toEqual([NOW]);
    expect(heard).toEqual(['o1', 'o2']);
  });

  it('is quiet when nothing is overdue', async () => {
    const heard: string[] = [];
    const sweep = createNoShowSweep(
      { markNoShows: async () => [] },
      () => NOW,
      (id) => heard.push(id),
    );
    expect(await sweep()).toBe(0);
    expect(heard).toEqual([]);
  });
});

describe('POST /internal/jobs/sweep', () => {
  const secret = 'a-job-secret-for-the-tests';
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
    orders: { create: unavailable, get: unavailable, list: unavailable },
    jobs: { secret, sweepHolds: async () => 1, sweepNoShows: async () => 3 },
  });

  it('runs both sweeps and reports both counts', async () => {
    const response = await app.request('/internal/jobs/sweep', {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ expired: 1, noShows: 3 });
  });
});
