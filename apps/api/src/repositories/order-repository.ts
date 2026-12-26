import type { PrismaClient } from '@scorns/db';
import { isOverdue } from '@scorns/domain/bake-batch';
import { transitionOrder } from '@scorns/domain/order';
import { AppError } from '../utils/errors';
import { pickupDeadlineFor } from './paid-order';
import { readStoreSettings } from './store-repository';
import { issueRemainder, releaseVoucher, takeVoucher } from './voucher-ledger';

const include = {
  items: {
    include: {
      batch: { select: { scheduledOutAt: true } },
      product: { select: { slug: true } },
    },
    orderBy: { id: 'asc' },
  },
  voucher: { select: { code: true, valueVnd: true, expiresAt: true } },
  delivery: {
    select: {
      addressText: true,
      contactName: true,
      contactPhone: true,
      note: true,
      distanceKm: true,
    },
  },
} as const;

export type NewOrder = {
  code: string;
  userId: string;
  /** Portions wanted per batch; one entry per batch. */
  lines: { bakeBatchId: string; quantity: number }[];
  /** Members with early access may hold a little sooner. */
  earlyAccess: boolean;
  now: Date;
  holdExpiresAt: Date;
  requestedAt: Date | null;
  /** Throws when the asked time does not fit the batches read inside the transaction. */
  checkRequestedAt: (lastOut: Date) => void;
  /** Where to take it; null when the customer collects it. */
  delivery: {
    addressText: string;
    lat: number;
    lng: number;
    distanceKm: number;
    contactName: string;
    contactPhone: string;
    note: string | null;
  } | null;
  /** One of the customer's vouchers to use, if any. */
  voucherCode: string | null;
  /** Works out money from the prices read inside the transaction and what the voucher is worth. */
  totals: (
    lines: { unitPriceVnd: number; quantity: number }[],
    voucherVnd: number,
  ) => {
    subtotalVnd: number;
    shippingVnd: number;
    discountVnd: number;
    totalVnd: number;
  };
};

const HOLDABLE = ['PLANNED', 'BAKING', 'OUT'];

/**
 * Database access for orders. Portions are held by one conditional UPDATE per batch that also checks
 * there is enough left, so two customers can never hold the same last portion (ADR-0005). All the
 * lines and the order itself are saved in one transaction: if one batch is sold out, nothing is held.
 */
export function createOrderRepository(prisma: PrismaClient) {
  return {
    async create(input: NewOrder) {
      return prisma.$transaction(
        async (tx) => {
          const ids = input.lines.map((line) => line.bakeBatchId);
          const batches = await tx.bakeBatch.findMany({
            where: { id: { in: ids } },
            include: { product: { select: { id: true, name: true, priceVnd: true } } },
          });
          const priced: {
            batchId: string;
            productId: string;
            name: unknown;
            unitPriceVnd: number;
            quantity: number;
          }[] = [];

          for (const line of input.lines) {
            const batch = batches.find((row) => row.id === line.bakeBatchId);
            if (!batch) throw new AppError('NOT_FOUND', 404, 'Batch not found');
            if (!HOLDABLE.includes(batch.status) && batch.status !== 'SOLD_OUT') {
              throw new AppError('BATCH_CLOSED', 409, 'This batch is no longer on sale');
            }

            // The only write to the stock: it succeeds only if the portions are really free.
            const held = await tx.$executeRaw`
            UPDATE bake_batch SET reserved_qty = reserved_qty + ${line.quantity}, updated_at = now()
            WHERE id = ${line.bakeBatchId}
              AND status IN ('PLANNED', 'BAKING', 'OUT')
              AND (status <> 'PLANNED' OR scheduled_out_at > ${input.now})
              AND (CASE WHEN ${input.earlyAccess} THEN early_reserve_from ELSE public_reserve_from END) <= ${input.now}
              AND quantity - reserved_qty - sold_qty >= ${line.quantity}`;
            if (held === 0) {
              // Nothing was changed: say why, so the customer knows what to do.
              const opensAt = input.earlyAccess ? batch.earlyReserveFrom : batch.publicReserveFrom;
              if (isOverdue(batch, input.now)) {
                throw new AppError('BATCH_CLOSED', 409, 'This batch is running late');
              }
              if (batch.status !== 'SOLD_OUT' && opensAt > input.now) {
                throw new AppError('RESERVE_NOT_OPEN', 409, 'Holding opens later for this batch');
              }
              throw new AppError('SOLD_OUT', 409, 'Not enough portions left');
            }
            priced.push({
              batchId: batch.id,
              productId: batch.product.id,
              name: batch.product.name,
              unitPriceVnd: batch.product.priceVnd,
              quantity: line.quantity,
            });
          }

          input.checkRequestedAt(
            new Date(Math.max(...batches.map((batch) => batch.scheduledOutAt.getTime()))),
          );
          let voucher: { id: string; valueVnd: number } | null = null;
          if (input.voucherCode) {
            voucher = await tx.voucher.findFirst({
              where: { code: input.voucherCode, userId: input.userId },
              select: { id: true, valueVnd: true },
            });
            if (!voucher || !(await takeVoucher(tx, voucher.id, input.userId, input.now))) {
              // Throwing rolls back the portions held above.
              throw new AppError('VOUCHER_UNAVAILABLE', 409, 'This voucher cannot be used');
            }
          }
          const totals = input.totals(priced, voucher?.valueVnd ?? 0);
          const order = await tx.order.create({
            data: {
              code: input.code,
              branchId: batches[0]?.branchId ?? '',
              userId: input.userId,
              channel: 'WEB',
              fulfillment: input.delivery ? 'DELIVERY' : 'PICKUP',
              requestedAt: input.requestedAt,
              ...(input.delivery ? { delivery: { create: input.delivery } } : {}),
              holdExpiresAt: input.holdExpiresAt,
              ...totals,
              usedVoucherId: voucher?.id ?? null,
              items: {
                create: priced.map((item) => ({
                  productId: item.productId,
                  bakeBatchId: item.batchId,
                  quantity: item.quantity,
                  unitPriceVnd: item.unitPriceVnd,
                  productName: item.name as object,
                })),
              },
              history: {
                create: { fromStatus: null, toStatus: 'PENDING_PAYMENT', actorId: input.userId },
              },
            },
            include,
          });
          if (order.totalVnd > 0) return order;

          // The voucher covers it all: there is nothing to transfer, so the order is paid now.
          await issueRemainder(tx, order);
          await tx.orderStatusHistory.create({
            data: { orderId: order.id, ...transitionOrder('PENDING_PAYMENT', 'PAID') },
          });
          return tx.order.update({
            where: { id: order.id },
            data: {
              status: 'PAID',
              holdExpiresAt: null,
              pickupDeadline: pickupDeadlineFor(
                order.fulfillment,
                batches,
                (await readStoreSettings(tx, order.branchId)).pickupGraceMinutes,
              ),
            },
            include,
          });
        },
        // A rush of customers queues for a database connection; give them time instead of failing.
        { maxWait: 15_000, timeout: 20_000 },
      );
    },

    /**
     * Lets go of the portions of every unpaid order whose hold ran out. Safe to run twice or from two
     * places at once: an order only moves once (conditional update), and only that move gives the
     * portions back. Returns the ids of the orders that expired just now.
     */
    async expireDue(now: Date, limit = 100): Promise<string[]> {
      const due = await prisma.order.findMany({
        where: { status: 'PENDING_PAYMENT', holdExpiresAt: { lte: now } },
        select: { id: true },
        orderBy: { holdExpiresAt: 'asc' },
        take: limit,
      });
      const expired: string[] = [];
      for (const { id } of due) {
        const done = await prisma.$transaction(async (tx) => {
          const moved = await tx.order.updateMany({
            where: { id, status: 'PENDING_PAYMENT', holdExpiresAt: { lte: now } },
            data: { status: 'EXPIRED' },
          });
          if (moved.count === 0) return false; // Paid or expired by someone else a moment ago.
          const items = await tx.orderItem.findMany({
            where: { orderId: id },
            select: { bakeBatchId: true, quantity: true },
          });
          for (const item of items) {
            await tx.$executeRaw`
              UPDATE bake_batch SET reserved_qty = reserved_qty - ${item.quantity}, updated_at = now()
              WHERE id = ${item.bakeBatchId} AND reserved_qty >= ${item.quantity}`;
          }
          const { usedVoucherId } = await tx.order.findUniqueOrThrow({
            where: { id },
            select: { usedVoucherId: true },
          });
          if (usedVoucherId) await releaseVoucher(tx, usedVoucherId);
          await tx.orderStatusHistory.create({
            data: { orderId: id, ...transitionOrder('PENDING_PAYMENT', 'EXPIRED') },
          });
          return true;
        });
        if (done) expired.push(id);
      }
      return expired;
    },

    /** Vouchers the customer can still use, the one that ends first at the top. */
    vouchers: (userId: string, now: Date) =>
      prisma.voucher.findMany({
        where: { userId, usedAt: null, expiresAt: { gt: now } },
        select: { code: true, valueVnd: true, expiresAt: true },
        orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
        take: 50,
      }),

    forUser: (userId: string, id: string) =>
      prisma.order.findFirst({ where: { id, userId }, include }),

    async listForUser(userId: string, window: { code?: string; skip: number; take: number }) {
      const where = { userId, ...(window.code ? { code: window.code } : {}) };
      const [rows, total] = await prisma.$transaction([
        prisma.order.findMany({
          where,
          include,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          skip: window.skip,
          take: window.take,
        }),
        prisma.order.count({ where }),
      ]);
      return { rows, total };
    },
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
