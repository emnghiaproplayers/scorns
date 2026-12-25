// Proves on a real Postgres that portions cannot be over-held: 20 customers ask at once for the one
// portion each from a batch that has only 5. Exactly 5 must succeed. Run by hand against the dev
// database: `pnpm test:concurrency`. Then it lets the holds run out and checks that the portions come
// back exactly once, even when the sweep runs twice at the same time. Last it walks a paid order through
// the counter steps, twice at once, and checks the portions turn from held into sold. It cleans up its own rows.
import { createPrismaClient } from '@scorns/db';
import { createAdminOrderRepository } from '../src/repositories/admin-order-repository';
import { createOrderRepository } from '../src/repositories/order-repository';
import { createPaymentRepository } from '../src/repositories/payment-repository';
import { createOrderService } from '../src/services/order-service';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = createPrismaClient(url);

const PORTIONS = 5;
const CUSTOMERS = 20;

const branch = await prisma.branch.findFirstOrThrow();
const product = await prisma.product.findFirstOrThrow({ where: { reservable: true } });
const user = await prisma.user.create({
  data: { name: 'Concurrency test', email: `concurrency-${Date.now()}@test.invalid` },
});
const now = new Date();
const batch = await prisma.bakeBatch.create({
  data: {
    branchId: branch.id,
    productId: product.id,
    quantity: PORTIONS,
    status: 'BAKING',
    scheduledOutAt: new Date(now.getTime() + 30 * 60_000),
    publicReserveFrom: new Date(now.getTime() - 30 * 60_000),
    earlyReserveFrom: new Date(now.getTime() - 40 * 60_000),
  },
});

const service = createOrderService(createOrderRepository(prisma));
const actor = { id: user.id } as Parameters<typeof service.create>[0];

try {
  const results = await Promise.allSettled(
    Array.from({ length: CUSTOMERS }, () =>
      service.create(actor, { items: [{ bakeBatchId: batch.id, quantity: 1 }] }),
    ),
  );
  const won = results.filter((result) => result.status === 'fulfilled').length;
  const soldOut = results.filter(
    (result) =>
      result.status === 'rejected' && (result.reason as { code?: string }).code === 'SOLD_OUT',
  ).length;
  const other = results
    .filter((r) => r.status === 'rejected' && (r.reason as { code?: string }).code !== 'SOLD_OUT')
    .map((r) => String((r as PromiseRejectedResult).reason?.message ?? r).slice(0, 120));
  if (other.length > 0) console.log('other failures:', [...new Set(other)]);
  const after = await prisma.bakeBatch.findUniqueOrThrow({ where: { id: batch.id } });
  console.log({
    customers: CUSTOMERS,
    portions: PORTIONS,
    won,
    soldOut,
    reservedQty: after.reservedQty,
  });
  if (won !== PORTIONS || soldOut !== CUSTOMERS - PORTIONS || after.reservedQty !== PORTIONS) {
    throw new Error('OVERSOLD: the stock rule failed');
  }
  console.log('OK: exactly', PORTIONS, 'of', CUSTOMERS, 'got a portion, nothing was oversold');

  // Ten minutes later nobody has paid: two sweeps at once must give the portions back exactly once.
  const repository = createOrderRepository(prisma);
  const later = new Date(now.getTime() + 11 * 60_000);
  const sweeps = await Promise.all([repository.expireDue(later), repository.expireDue(later)]);
  const expired = sweeps.flat().length;
  const released = await prisma.bakeBatch.findUniqueOrThrow({ where: { id: batch.id } });
  const states = await prisma.order.findMany({ where: { userId: user.id } });
  console.log({ expired, reservedQty: released.reservedQty });
  if (
    expired !== PORTIONS ||
    released.reservedQty !== 0 ||
    states.some((order) => order.status !== 'EXPIRED')
  ) {
    throw new Error('EXPIRY: portions were not given back exactly once');
  }
  console.log('OK: the', PORTIONS, 'abandoned holds expired once and the portions are free again');

  // The counter: two people press "start preparing" at once on a paid order of 2 portions.
  const mine = await service.create(actor, { items: [{ bakeBatchId: batch.id, quantity: 2 }] });
  await prisma.order.update({ where: { code: mine.code }, data: { status: 'PAID' } });
  const counter = createAdminOrderRepository(prisma);
  const both = await Promise.all([
    counter.change(mine.code, 'PAID', 'PREPARING', user.id),
    counter.change(mine.code, 'PAID', 'PREPARING', user.id),
  ]);
  if (both.filter(Boolean).length !== 1) throw new Error('COUNTER: both presses won');
  await counter.change(mine.code, 'PREPARING', 'READY', user.id);
  await counter.change(mine.code, 'READY', 'PICKED_UP', user.id);
  const handed = await prisma.bakeBatch.findUniqueOrThrow({ where: { id: batch.id } });
  const lines = await prisma.orderStatusHistory.count({ where: { orderId: mine.id } });
  console.log({ reservedQty: handed.reservedQty, soldQty: handed.soldQty, historyLines: lines });
  if (handed.reservedQty !== 0 || handed.soldQty !== 2 || lines !== 4) {
    throw new Error('COUNTER: portions or history are wrong after the hand-over');
  }
  console.log('OK: one press won, and the 2 held portions became sold');

  // One voucher, two orders at once: only one may use it. It is worth 10.000đ more than a portion.
  const price = product.priceVnd;
  const giveVoucher = (code: string, valueVnd: number) =>
    prisma.voucher.create({
      data: {
        code: `${code}-${user.id}`,
        userId: user.id,
        valueVnd,
        expiresAt: new Date(now.getTime() + 86_400_000),
      },
    });
  const rich = await giveVoucher('RICH', price + 10_000);
  const one = { items: [{ bakeBatchId: batch.id, quantity: 1 }] };
  const race = await Promise.allSettled([
    service.create(actor, { ...one, voucherCode: rich.code }),
    service.create(actor, { ...one, voucherCode: rich.code }),
  ]);
  const winners = race.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const free = winners[0];
  const change = await service.vouchers(actor);
  console.log({ winners: winners.length, status: free?.status, total: free?.totalVnd, change });
  if (winners.length !== 1 || free?.status !== 'PAID' || free.totalVnd !== 0) {
    throw new Error('VOUCHER: it was used twice, or a covered order was not paid');
  }
  if (change.length !== 1 || change[0]?.valueVnd !== 10_000) {
    throw new Error('VOUCHER: the remainder is wrong');
  }
  // Cancelled by the counter: what the voucher paid comes back.
  await counter.change(free.code, 'PAID', 'CANCELLED', user.id);
  const back = (await service.vouchers(actor)).map((v) => v.valueVnd).sort((a, b) => a - b);
  if (back.join() !== [10_000, price].sort((a, b) => a - b).join()) {
    throw new Error(`VOUCHER: refund of a voucher order is wrong: ${back.join()}`);
  }
  console.log('OK: one voucher, one order; the rest and the refund came back');

  // An unpaid order gives its voucher back; late money cannot revive it once the voucher is gone.
  const small = await giveVoucher('SMALL', 1_000);
  const unpaid = await service.create(actor, { ...one, voucherCode: small.code });
  await repository.expireDue(later);
  const released2 = await prisma.voucher.findUniqueOrThrow({ where: { id: small.id } });
  if (released2.usedAt !== null) throw new Error('VOUCHER: not given back after the hold ran out');
  await prisma.voucher.update({ where: { id: small.id }, data: { usedAt: now } });
  const late = await createPaymentRepository(prisma).settle({
    provider: 'test',
    externalId: `late-${user.id}`,
    payload: {},
    orderCode: unpaid.code,
    amountVnd: unpaid.totalVnd,
    now,
  });
  console.log({ lateOutcome: late.outcome });
  if (late.outcome !== 'needs-refund') throw new Error('VOUCHER: a used voucher was counted again');
  console.log('OK: the voucher came back on expiry and could not be counted twice');
} finally {
  await prisma.payment.deleteMany({ where: { order: { userId: user.id } } });
  await prisma.webhookEvent.deleteMany({ where: { externalId: `late-${user.id}` } });
  await prisma.order.updateMany({ where: { userId: user.id }, data: { usedVoucherId: null } });
  await prisma.voucher.deleteMany({ where: { userId: user.id } });
  await prisma.order.deleteMany({ where: { userId: user.id } });
  await prisma.bakeBatch.delete({ where: { id: batch.id } });
  await prisma.user.delete({ where: { id: user.id } });
  await prisma.$disconnect();
}
