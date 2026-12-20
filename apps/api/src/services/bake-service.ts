import {
  applyBatchAction,
  availableQty,
  type BatchStatus,
  defaultReserveWindows,
  isBatchEditable,
} from '@scorns/domain/bake-batch';
import { type Clock, now } from '@scorns/domain/clock';
import { fromVnLocal, vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { bakeBatchSchema } from '@scorns/shared/bakes';
import { localizedTextSchema } from '@scorns/shared/catalog';
import type { BakeRepository } from '../repositories/bake-repository';
import { AppError } from '../utils/errors';

type Row = NonNullable<Awaited<ReturnType<BakeRepository['batch']>>>;

function toBatch({ product, ...row }: Row) {
  return bakeBatchSchema.parse({
    id: row.id,
    productId: row.productId,
    productSlug: product.slug,
    productName: localizedTextSchema.parse(product.name),
    bakeMinutes: product.bakeMinutes,
    quantity: row.quantity,
    reservedQty: row.reservedQty,
    soldQty: row.soldQty,
    available: availableQty(row),
    status: row.status,
    scheduledOutAt: row.scheduledOutAt.toISOString(),
    outAt: row.outAt?.toISOString() ?? null,
    earlyReserveFrom: row.earlyReserveFrom.toISOString(),
    publicReserveFrom: row.publicReserveFrom.toISOString(),
  });
}

export function createBakeService(
  repository: BakeRepository,
  clock: Clock = now,
  /** Called after a change to a batch was saved. */
  onChange: (batchId: string) => void = () => {},
): ApiSources['adminBakes'] {
  const load = async (id: string) => {
    const row = await repository.batch(id);
    if (!row) throw new AppError('NOT_FOUND', 404, 'Batch not found');
    return row;
  };

  const branchOf = async (actor: { branchId: string | null }) => {
    const branchId = actor.branchId ?? (await repository.defaultBranchId());
    if (!branchId) throw new AppError('NOT_FOUND', 404, 'No store is set up');
    return branchId;
  };

  return {
    async list(actor, { date }) {
      const day = date ? fromVnLocal(date, '00:00') : null;
      if (date && !day) throw new AppError('INVALID_INPUT', 400, 'The date is not valid');
      const { start, end } = vnDayRange(day ?? clock());
      const rows = await repository.between(await branchOf(actor), start, end);
      return rows.map(toBatch);
    },

    async create(actor, input) {
      const product = await repository.product(input.productId);
      if (!product) throw new AppError('NOT_FOUND', 404, 'Product not found');
      // Only hot items are held ahead of the oven; plain ones are sold from the counter.
      if (!product.reservable) {
        throw new AppError('NOT_RESERVABLE', 409, 'This product cannot be held ahead of the oven');
      }
      const scheduledOutAt = new Date(input.scheduledOutAt);
      const row = await repository.create({
        branchId: await branchOf(actor),
        productId: input.productId,
        quantity: input.quantity,
        scheduledOutAt,
        ...defaultReserveWindows(scheduledOutAt),
      });
      onChange(row.id);
      return toBatch(row);
    },

    async update(_actor, id, input) {
      const existing = await load(id);
      const scheduledOutAt = input.scheduledOutAt ? new Date(input.scheduledOutAt) : undefined;
      const saved = await repository.edit(id, {
        quantity: input.quantity,
        ...(scheduledOutAt ? { scheduledOutAt, ...defaultReserveWindows(scheduledOutAt) } : {}),
      });
      if (saved) {
        onChange(id);
        return toBatch(saved);
      }
      // Nothing changed: say whether the batch is finished or the quantity is too low.
      if (!isBatchEditable(existing.status as BatchStatus)) {
        throw new AppError('BATCH_LOCKED', 409, 'This batch is out of the oven already');
      }
      throw new AppError('BELOW_COMMITTED', 409, 'There are more portions held or sold than that');
    },

    async act(_actor, id, action) {
      const existing = await load(id);
      const from = existing.status as BatchStatus;
      const to = applyBatchAction(from, action);
      if (!to) throw new AppError('INVALID_TRANSITION', 409, `Cannot ${action} a ${from} batch`);
      const outAt = to === 'OUT' ? clock() : undefined;
      if (!(await repository.changeStatus(id, from, to, outAt))) {
        // Someone else moved it first.
        throw new AppError('INVALID_TRANSITION', 409, 'The batch was changed by someone else');
      }
      onChange(id);
      return toBatch(await load(id));
    },
  };
}
