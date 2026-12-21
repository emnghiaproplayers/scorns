// Proves on a real Postgres the whole life of a held portion after payment: collected on time,
// not collected (voucher, once, even when the job runs twice at once), money that arrives late while
// stock remains, and money that arrives late after the stock is gone. Run by hand against the dev
// database: `pnpm test:pickup`. It cleans up its own rows.
import { createPrismaClient } from '@scorns/db';
import { createAdminOrderRepository } from '../src/repositories/admin-order-repository';
import { createOrderRepository } from '../src/repositories/order-repository';
import {
  createPaymentRepository,
  PICKUP_GRACE_MINUTES,
} from '../src/repositories/payment-repository';
import { createOrderService } from '../src/services/order-service';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = createPrismaClient(url);

const stamp = Date.now();
const branch = await prisma.branch.findFirstOrThrow();
const product = await prisma.product.findFirstOrThrow({ where: { reservable: true } });
const user = await prisma.user.create({
  data: { name: 'Pickup test', email: `pickup-${stamp}@test.invalid` },
});
const other = await prisma.user.create({
  data: { name: 'Pickup test 2', email: `pickup2-${stamp}@test.invalid` },
});
const now = new Date();
const batchIds: string[] = [];

const orders = createOrderRepository(prisma);
const counter = createAdminOrderRepository(prisma);
const payments = createPaymentRepository(prisma);
const service = createOrderService(orders);
const as = (id: string) => ({ id }) as Parameters<typeof service.create>[0];

let payment = 0;
const pay = (orderCode: string, amountVnd: number) =>
  payments.settle({
    provider: 'test',
    externalId: `pickup-${stamp}-${++payment}`,
    payload: {},
    orderCode,
    amountVnd,
    now: new Date(),
  });

async function newBatch(quantity: number) {
  const batch = await prisma.bakeBatch.create({
    data: {
      branchId: branch.id,
      productId: product.id,
      quantity,
      status: 'BAKING',
      scheduledOutAt: now,
      publicReserveFrom: new Date(now.getTime() - 60 * 60_000),
      earlyReserveFrom: new Date(now.getTime() - 70 * 60_000),
    },
  });
  batchIds.push(batch.id);
  return batch;
}
const stock = (id: string) => prisma.bakeBatch.findUniqueOrThrow({ where: { id } });
function expect(label: string, actual: unknown, wanted: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    throw new Error(`${label}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(wanted)}`);
  }
}

try {
  // 1. Collected on time.
  {
    const batch = await newBatch(3);
    const order = await service.create(as(user.id), {
      items: [{ bakeBatchId: batch.id, quantity: 2 }],
    });
    expect('on time: payment', (await pay(order.code, order.totalVnd)).outcome, 'paid');
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(
      'on time: deadline',
      paid.pickupDeadline?.getTime(),
      batch.scheduledOutAt.getTime() + PICKUP_GRACE_MINUTES * 60_000,
    );
    await counter.change(order.code, 'PAID', 'PREPARING', user.id);
    await counter.change(order.code, 'PREPARING', 'READY', user.id);
    // Still inside the window: the job must leave a ready order alone.
    expect('on time: job before deadline', await orders.markNoShows(now), []);
    await counter.change(order.code, 'READY', 'PICKED_UP', user.id);
    const after = await stock(batch.id);
    expect('on time: stock', [after.reservedQty, after.soldQty], [0, 2]);
    expect('on time: vouchers', await prisma.voucher.count({ where: { userId: user.id } }), 0);
    console.log('OK 1: collected on time -> sold, no voucher, job left it alone');
  }

  // 2. Not collected: the job runs twice at once and pays out exactly once.
  {
    const batch = await newBatch(3);
    const order = await service.create(as(user.id), {
      items: [{ bakeBatchId: batch.id, quantity: 1 }],
    });
    await pay(order.code, order.totalVnd);
    await counter.change(order.code, 'PAID', 'PREPARING', user.id);
    await counter.change(order.code, 'PREPARING', 'READY', user.id);
    const late = new Date(now.getTime() + (PICKUP_GRACE_MINUTES + 1) * 60_000);
    const runs = await Promise.all([orders.markNoShows(late), orders.markNoShows(late)]);
    expect('no-show: moved once', runs.flat(), [order.id]);
    const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect('no-show: status', saved.status, 'NO_SHOW');
    const vouchers = await prisma.voucher.findMany({ where: { sourceOrderId: order.id } });
    expect('no-show: one voucher', vouchers.length, 1);
    expect('no-show: value', vouchers[0]?.valueVnd, order.totalVnd);
    expect('no-show: owner', vouchers[0]?.userId, user.id);
    const after = await stock(batch.id);
    expect('no-show: stock back', [after.reservedQty, after.soldQty], [0, 0]);
    console.log('OK 2: not collected -> NO_SHOW, portions back once, one voucher');
  }

  // 3. Money arrives after the hold ran out, and portions are still free.
  {
    const batch = await newBatch(3);
    const order = await service.create(as(user.id), {
      items: [{ bakeBatchId: batch.id, quantity: 1 }],
    });
    const later = new Date(Date.now() + 11 * 60_000);
    await orders.expireDue(later);
    expect('late: expired', (await stock(batch.id)).reservedQty, 0);
    expect('late: payment', (await pay(order.code, order.totalVnd)).outcome, 'paid');
    const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect('late: status', saved.status, 'PAID');
    expect('late: portion held again', (await stock(batch.id)).reservedQty, 1);
    console.log('OK 3: late money, stock left -> order accepted');
  }

  // 4. Money arrives after the hold ran out, and someone else took the last portion.
  {
    const batch = await newBatch(1);
    const order = await service.create(as(user.id), {
      items: [{ bakeBatchId: batch.id, quantity: 1 }],
    });
    await orders.expireDue(new Date(Date.now() + 11 * 60_000));
    await service.create(as(other.id), { items: [{ bakeBatchId: batch.id, quantity: 1 }] });
    expect('refund: payment', (await pay(order.code, order.totalVnd)).outcome, 'needs-refund');
    const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect('refund: status', saved.status, 'NEEDS_REFUND');
    expect('refund: other customer keeps it', (await stock(batch.id)).reservedQty, 1);
    expect(
      'refund: money kept on record',
      await prisma.payment.count({ where: { orderId: order.id } }),
      1,
    );
    console.log('OK 4: late money, sold out -> NEEDS_REFUND, money on record');
  }
} finally {
  const ids = { in: [user.id, other.id] };
  await prisma.voucher.deleteMany({ where: { userId: ids } });
  await prisma.payment.deleteMany({ where: { order: { userId: ids } } });
  await prisma.webhookEvent.deleteMany({
    where: { externalId: { startsWith: `pickup-${stamp}` } },
  });
  await prisma.order.deleteMany({ where: { userId: ids } });
  await prisma.bakeBatch.deleteMany({ where: { id: { in: batchIds } } });
  await prisma.user.deleteMany({ where: { id: ids } });
  await prisma.$disconnect();
}
