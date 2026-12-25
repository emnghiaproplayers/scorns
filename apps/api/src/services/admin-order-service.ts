import { type Clock, now } from '@scorns/domain/clock';
import {
  InvalidOrderTransition,
  type OrderStatus,
  STAFF_ORDER_ACTIONS,
  staffActionAllowed,
  transitionOrder,
} from '@scorns/domain/order';
import { vnDayRange } from '@scorns/domain/time';
import type { ApiSources } from '@scorns/shared/api';
import { localizedTextSchema } from '@scorns/shared/catalog';
import { staffOrderDetailSchema, staffOrderSchema } from '@scorns/shared/orders';
import type { AdminOrderRepository } from '../repositories/admin-order-repository';
import { AppError } from '../utils/errors';

type Row = NonNullable<Awaited<ReturnType<AdminOrderRepository['byCode']>>>;

function toStaffOrder(row: Row) {
  return {
    id: row.id,
    code: row.code,
    status: row.status,
    fulfillment: row.fulfillment,
    requestedAt: row.requestedAt?.toISOString() ?? null,
    delivery: row.delivery,
    items: row.items.map((item) => ({
      bakeBatchId: item.bakeBatchId,
      productSlug: item.product.slug,
      productName: localizedTextSchema.parse(item.productName),
      quantity: item.quantity,
      unitPriceVnd: item.unitPriceVnd,
      scheduledOutAt: item.batch.scheduledOutAt.toISOString(),
    })),
    totalVnd: row.totalVnd,
    createdAt: row.createdAt.toISOString(),
    pickupDeadline: row.pickupDeadline?.toISOString() ?? null,
    customerName: row.user.name,
  };
}

/** Only a shipper moves an order out for delivery and hands it over at the door. */
function actorOf(line: Row['history'][number], customerId: string) {
  if (!line.actorId) return 'SYSTEM';
  if (line.actorId === customerId) return 'CUSTOMER';
  if (line.toStatus === 'OUT_FOR_DELIVERY' || line.toStatus === 'DELIVERED') return 'SHIPPER';
  return 'STAFF';
}

const toDetail = (row: Row) =>
  staffOrderDetailSchema.parse({
    ...toStaffOrder(row),
    history: row.history.map((line) => ({
      fromStatus: line.fromStatus,
      toStatus: line.toStatus,
      actor: actorOf(line, row.userId),
      createdAt: line.createdAt.toISOString(),
    })),
  });

export type StaffNotifier = (orderId: string, status: OrderStatus) => void;

/** The counter's side of orders: today's board and the steps from paid to handed over. */
export function createAdminOrderService(
  repository: AdminOrderRepository,
  clock: Clock = now,
  watchToken: () => string | null = () => null,
  notify: StaffNotifier = () => {},
): ApiSources['adminOrders'] {
  const load = async (code: string) => repository.byCode(code.toUpperCase());

  return {
    async list(actor) {
      const branchId = actor.branchId ?? (await repository.defaultBranchId());
      if (!branchId) throw new AppError('NOT_FOUND', 404, 'No store is set up');
      const { start, end } = vnDayRange(clock());
      const rows = await repository.list(branchId, start, end);
      return {
        items: rows.map((row) => staffOrderSchema.parse(toStaffOrder(row))),
        watchToken: watchToken(),
      };
    },

    async get(_actor, code) {
      const row = await load(code);
      return row ? toDetail(row) : null;
    },

    async act(actor, code, action) {
      const existing = await load(code);
      if (!existing) throw new AppError('NOT_FOUND', 404, 'Order not found');
      const step = STAFF_ORDER_ACTIONS[action];
      const from = existing.status as OrderStatus;
      // The order must be where this action starts: asking for READY on a PAID order is refused.
      try {
        if (!staffActionAllowed(action, from, existing.fulfillment))
          throw new InvalidOrderTransition(from, step.to);
        transitionOrder(from, step.to);
      } catch (error) {
        if (error instanceof InvalidOrderTransition) {
          throw new AppError(
            'INVALID_TRANSITION',
            409,
            `Cannot ${action} an order that is ${from}`,
          );
        }
        throw error;
      }
      if (!(await repository.change(existing.code, from, step.to, actor.id))) {
        throw new AppError('INVALID_TRANSITION', 409, 'The order was changed by someone else');
      }
      notify(existing.id, step.to);
      const saved = await load(existing.code);
      if (!saved) throw new AppError('NOT_FOUND', 404, 'Order not found');
      return toDetail(saved);
    },
  };
}
