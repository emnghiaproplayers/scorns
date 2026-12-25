import { randomInt } from 'node:crypto';
import type { PrismaClient } from '@scorns/db';
import { newVoucherCode, refundVoucher, voucherRemainder } from '@scorns/domain/voucher';

// The client handed to an interactive transaction.
type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

const secureRandom = () => randomInt(0, 2 ** 30) / 2 ** 30;

/**
 * Takes a voucher for one order. The conditional update is the only way to take it, so two orders can
 * never both use the same one. Returns false when it is already used or past its date.
 */
export async function takeVoucher(tx: Tx, voucherId: string, userId: string, now: Date) {
  const taken = await tx.voucher.updateMany({
    where: { id: voucherId, userId, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  return taken.count === 1;
}

/** An order that was never paid gives its voucher back. */
export async function releaseVoucher(tx: Tx, voucherId: string) {
  await tx.voucher.update({ where: { id: voucherId }, data: { usedAt: null } });
}

/**
 * Called once, when an order becomes paid: what the voucher was worth beyond that order comes back as
 * a new voucher with the same last day.
 */
export async function issueRemainder(
  tx: Tx,
  order: { userId: string; usedVoucherId: string | null; discountVnd: number },
) {
  if (!order.usedVoucherId) return;
  const used = await tx.voucher.findUniqueOrThrow({ where: { id: order.usedVoucherId } });
  const valueVnd = voucherRemainder(used.valueVnd, order.discountVnd);
  if (valueVnd === 0) return;
  await tx.voucher.create({
    data: {
      code: newVoucherCode(secureRandom),
      userId: order.userId,
      valueVnd,
      expiresAt: used.expiresAt,
    },
  });
}

/**
 * The money side of a cancelled or missed paid order, run inside the transaction that already moved
 * it: the held portions go back to the batch and the customer gets a voucher for the whole order.
 * The unique `sourceOrderId` makes a second payout for the same order impossible.
 */
export async function releaseAndRefund(
  tx: Tx,
  order: { id: string; userId: string; totalVnd: number; discountVnd: number },
  items: { bakeBatchId: string; quantity: number }[],
  now: Date,
) {
  for (const item of items) {
    await tx.$executeRaw`
      UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, updated_at = now()
      WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
  }
  const { valueVnd, expiresAt } = refundVoucher(order, now);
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
