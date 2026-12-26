import type { PrismaClient } from '@scorns/db';
import { transitionOrder } from '@scorns/domain/order';
import { pickupDeadlineFor } from './paid-order';
import { readStoreSettings } from './store-repository';
import { issueRemainder, takeVoucher } from './voucher-ledger';

export type Settlement =
  | 'duplicate'
  | 'ignored'
  | 'underpaid'
  | 'paid'
  | 'needs-refund'
  | 'already-settled';

export type ReceivedPayment = {
  provider: string;
  externalId: string;
  payload: unknown;
  /** Null when the transfer is not money coming in for an order. */
  orderCode: string | null;
  amountVnd: number;
  now: Date;
};

const isUniqueClash = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002';

/**
 * Database side of a payment. One transaction records the webhook, the money and the new order status;
 * the unique key on the webhook makes a repeated delivery do nothing at all.
 */
export function createPaymentRepository(prisma: PrismaClient) {
  return {
    async settle(input: ReceivedPayment): Promise<{ outcome: Settlement; orderId: string | null }> {
      try {
        return await prisma.$transaction(
          async (tx) => {
            await tx.webhookEvent.create({
              data: {
                provider: input.provider,
                externalId: input.externalId,
                payload: input.payload as object,
              },
            });
            const order = input.orderCode
              ? await tx.order.findUnique({
                  where: { code: input.orderCode },
                  include: { items: { include: { batch: true } } },
                })
              : null;
            if (!order) return { outcome: 'ignored' as const, orderId: null };

            await tx.payment.create({
              data: {
                orderId: order.id,
                provider: input.provider,
                externalId: input.externalId,
                amountVnd: input.amountVnd,
              },
            });
            const done = (outcome: Settlement) => ({ outcome, orderId: order.id });
            if (order.status !== 'PENDING_PAYMENT' && order.status !== 'EXPIRED') {
              return done('already-settled');
            }
            if (input.amountVnd < order.totalVnd) return done('underpaid');

            let next: 'PAID' | 'NEEDS_REFUND' = 'PAID';
            if (order.status === 'EXPIRED') {
              // The portions went back to the batch: take them again if they are still free.
              for (const item of order.items) {
                const held = await tx.$executeRaw`
                  UPDATE bake_batch SET reserved_qty = reserved_qty + ${item.quantity}, updated_at = now()
                  WHERE id = ${item.bakeBatchId} AND status IN ('PLANNED', 'BAKING', 'OUT')
                    AND quantity - reserved_qty - sold_qty >= ${item.quantity}`;
                if (held === 0) next = 'NEEDS_REFUND';
              }
              // The voucher went back too; the customer only paid the rest, so it must still be free.
              if (
                order.usedVoucherId &&
                !(await takeVoucher(tx, order.usedVoucherId, order.userId, input.now))
              ) {
                next = 'NEEDS_REFUND';
              }
              if (next === 'NEEDS_REFUND') {
                // Give back whatever this loop did take; the order is not going ahead.
                throw new CannotRevive();
              }
            }

            const history = transitionOrder(order.status, next);
            const moved = await tx.order.updateMany({
              where: { id: order.id, status: order.status },
              data: {
                status: next,
                holdExpiresAt: null,
                pickupDeadline: pickupDeadlineFor(
                  order.fulfillment,
                  order.items.map((item) => item.batch),
                  (await readStoreSettings(tx, order.branchId)).pickupGraceMinutes,
                ),
              },
            });
            if (moved.count === 0) return done('already-settled');
            await tx.orderStatusHistory.create({ data: { orderId: order.id, ...history } });
            await issueRemainder(tx, order);
            return done('paid');
          },
          { maxWait: 15_000, timeout: 20_000 },
        );
      } catch (error) {
        if (isUniqueClash(error)) return { outcome: 'duplicate', orderId: null };
        if (error instanceof CannotRevive) return this.flagRefund(input);
        throw error;
      }
    },

    /** Late money and no portions (or no voucher) left: keep the money on record and ask staff to refund it. */
    async flagRefund(input: ReceivedPayment) {
      return prisma.$transaction(async (tx) => {
        await tx.webhookEvent.create({
          data: {
            provider: input.provider,
            externalId: input.externalId,
            payload: input.payload as object,
          },
        });
        const order = await tx.order.findUniqueOrThrow({
          where: { code: input.orderCode ?? '' },
        });
        await tx.payment.create({
          data: {
            orderId: order.id,
            provider: input.provider,
            externalId: input.externalId,
            amountVnd: input.amountVnd,
          },
        });
        const history = transitionOrder(order.status, 'NEEDS_REFUND');
        await tx.order.update({ where: { id: order.id }, data: { status: 'NEEDS_REFUND' } });
        await tx.orderStatusHistory.create({ data: { orderId: order.id, ...history } });
        return { outcome: 'needs-refund' as const, orderId: order.id };
      });
    },
  };
}

class CannotRevive extends Error {}

export type PaymentRepository = Pick<ReturnType<typeof createPaymentRepository>, 'settle'>;
