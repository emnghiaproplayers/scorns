import { availableQty, isOverdue } from '@scorns/domain/bake-batch';
import { type Clock, now } from '@scorns/domain/clock';
import { vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { ovenBoardSchema } from '@scorns/shared/bakes';
import { localizedTextSchema } from '@scorns/shared/catalog';
import type { BakeRepository } from '../repositories/bake-repository';
import { AppError } from '../utils/errors';

/** The public board of one day. Abandoned holds are let go first, so the numbers are honest. */
export function createOvenService(
  repository: BakeRepository,
  sweep: () => Promise<unknown>,
  clock: Clock = now,
): NonNullable<ApiSources['oven']> {
  return {
    async board() {
      await sweep();
      const branchId = await repository.defaultBranchId();
      if (!branchId) throw new AppError('NOT_FOUND', 404, 'No store is set up');
      const at = clock();
      const { start, end } = vnDayRange(at);
      const rows = await repository.board(branchId, start, end);
      return ovenBoardSchema.parse({
        branchId,
        serverTime: at.toISOString(),
        batches: rows
          .filter((row) => !isOverdue(row, at))
          .map((row) => ({
            id: row.id,
            productSlug: row.product.slug,
            productName: localizedTextSchema.parse(row.product.name),
            imageUrl: row.product.images[0]?.url ?? null,
            unitPriceVnd: row.product.priceVnd,
            scheduledOutAt: row.scheduledOutAt.toISOString(),
            outAt: row.outAt?.toISOString() ?? null,
            publicReserveFrom: row.publicReserveFrom.toISOString(),
            status: row.status,
            available: availableQty(row),
          })),
      });
    },
  };
}
