import type { Me } from '@scorns/shared/auth';
import { costingSchema } from '@scorns/shared/costing';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { CostingRepository } from './repositories/costing-repository';
import { createCostingService } from './services/costing-service';

const name = { vi: 'Bánh', en: 'Cake' };
const repository: CostingRepository = {
  costs: async () => [
    { productId: 'good', name, priceVnd: 45_000, unitCostVnd: 9000, shares: { butter: 5000 } },
    { productId: 'thin', name, priceVnd: 20_000, unitCostVnd: 12_000, shares: { butter: 100 } },
  ],
  ingredients: async () => [
    { id: 'butter', name, unit: 'G', prices: [{ packPriceVnd: 250_000, packSize: 1000 }] },
  ],
  countOnSale: async () => 5,
};

const app = createApp({
  currentUser: async (headers: Headers) => {
    const role = headers.get('x-test-role') as Me['role'] | null;
    return role ? ({ id: role, role } as Me) : null;
  },
  costing: createCostingService(repository),
} as unknown as Parameters<typeof createApp>[0]);
const get = (role?: string) =>
  app.request('/admin/costing', { headers: role ? { 'x-test-role': role } : {} });

describe('margin report', () => {
  it('lists the lowest margin first and counts what has no recipe', async () => {
    const report = costingSchema.parse(await (await get('ADMIN')).json());
    expect(report.items.map((item) => item.productId)).toEqual(['thin', 'good']);
    expect(report.ingredients[0]?.unitCostVnd).toBe(250);
    expect(report.withoutRecipe).toBe(3);
  });

  it('is for the admin only', async () => {
    expect((await get()).status).toBe(401);
    for (const role of ['BAKER', 'COUNTER_STAFF', 'SHIPPER', 'CUSTOMER']) {
      expect((await get(role)).status).toBe(403);
    }
  });
});
