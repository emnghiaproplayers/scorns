import { randomInt } from 'node:crypto';
import type { PrismaClient } from '@scorns/db';
import { newVoucherCode, refundVoucher } from '@scorns/domain/voucher';

// The client handed to an interactive transaction.
type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

const secureRandom = () => randomInt(0, 2 ** 30) / 2 ** 30;

/**
 * The money side of a cancelled or missed paid order, run inside the transaction that already moved
 * it: the held portions go back to the batch and the customer gets a voucher for the whole order.
 * The unique `sourceOrderId` makes a second payout for the same order impossible.
 */
export async function releaseAndRefund(
  tx: Tx,
  order: { id: string; userId: string; totalVnd: number },
  items: { bakeBatchId: string; quantity: number }[],
  now: Date,
) {
  for (const item of items) {
    await tx.$executeRaw`
      UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, updated_at = now()
      WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
  }
  const { valueVnd, expiresAt } = refundVoucher(order.totalVnd, now);
  if (valueVnd <= 0) return;
  await tx.voucher.create({
    data: {
      code: newVoucherCode(secureRandom),
      userId: order.userId,
      valueVnd,
      expiresAt,
      sourceOrderId: order.id,
    },
  });
}
