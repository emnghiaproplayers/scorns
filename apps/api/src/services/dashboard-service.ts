import { availableQty } from '@scorns/domain/bake-batch';
import { type Clock, now } from '@scorns/domain/clock';
import { vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { dashboardSchema } from '@scorns/shared/dashboard';
import type { DashboardRepository } from '../repositories/dashboard-repository';
import { AppError } from '../utils/errors';

export function createDashboardService(
  repository: DashboardRepository,
  clock: Clock = now,
): NonNullable<ApiSources['dashboard']> {
  return async (actor) => {
    const branchId = actor.branchId ?? (await repository.defaultBranchId());
    if (!branchId) throw new AppError('NOT_FOUND', 404, 'No store is set up');
    const { start, end } = vnDayRange(clock());
    const numbers = await repository.today(branchId, start, end);
    const inStatus = (status: string) =>
      numbers.open.find((row) => row.status === status)?._count._all ?? 0;
    return dashboardSchema.parse({
      revenueVnd: numbers.money._sum.amountVnd ?? 0,
      orders: {
        PAID: inStatus('PAID'),
        PREPARING: inStatus('PREPARING'),
        READY: inStatus('READY'),
        OUT_FOR_DELIVERY: inStatus('OUT_FOR_DELIVERY'),
        DONE: numbers.done,
      },
      baking: numbers.baking,
      ovens: numbers.ovens.map((batch) => ({
        id: batch.id,
        productName: batch.product.name,
        scheduledOutAt: batch.scheduledOutAt.toISOString(),
        status: batch.status,
        available: Math.max(0, availableQty(batch)),
        quantity: batch.quantity,
      })),
      delivering: numbers.delivering,
      waitingShipper: numbers.waitingShipper,
    });
  };
}
