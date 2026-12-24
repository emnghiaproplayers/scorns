import { describe, expect, it } from 'vitest';
import {
  applyBatchAction,
  availableQty,
  type BatchStatus,
  defaultReserveWindows,
  isBatchEditable,
  isBatchOnSale,
  isFreshlyOut,
  isOverdue,
  isReserveOpen,
  sortForKitchen,
} from './bake-batch';

describe('availableQty', () => {
  it('is the total minus what is held and what is sold', () => {
    expect(availableQty({ quantity: 12, reservedQty: 3, soldQty: 4 })).toBe(5);
  });
  it('never goes below zero', () => {
    expect(availableQty({ quantity: 2, reservedQty: 2, soldQty: 1 })).toBe(0);
  });
});

describe('applyBatchAction', () => {
  it('walks PLANNED, BAKING, OUT', () => {
    expect(applyBatchAction('PLANNED', 'START')).toBe('BAKING');
    expect(applyBatchAction('BAKING', 'OUT')).toBe('OUT');
  });
  it('lets a batch be cancelled before it is out', () => {
    expect(applyBatchAction('PLANNED', 'CANCEL')).toBe('CANCELLED');
    expect(applyBatchAction('BAKING', 'CANCEL')).toBe('CANCELLED');
  });
  it('refuses steps out of order or after the end', () => {
    expect(applyBatchAction('PLANNED', 'OUT')).toBeNull();
    expect(applyBatchAction('OUT', 'CANCEL')).toBeNull();
    expect(applyBatchAction('SOLD_OUT', 'START')).toBeNull();
    expect(applyBatchAction('CANCELLED', 'START')).toBeNull();
  });
});

describe('defaultReserveWindows', () => {
  it('opens to everyone an hour early and to members ten minutes before that', () => {
    const out = new Date('2026-12-16T08:30:00Z');
    const { publicReserveFrom, earlyReserveFrom } = defaultReserveWindows(out);
    expect(publicReserveFrom.toISOString()).toBe('2026-12-16T07:30:00.000Z');
    expect(earlyReserveFrom.toISOString()).toBe('2026-12-16T07:20:00.000Z');
  });
});

describe('status helpers', () => {
  it('allows edits only before the batch is out', () => {
    expect(isBatchEditable('PLANNED')).toBe(true);
    expect(isBatchEditable('BAKING')).toBe(true);
    expect(isBatchEditable('OUT')).toBe(false);
  });
  it('shows customers upcoming and shelf batches, not finished or cancelled ones', () => {
    expect(isBatchOnSale('OUT')).toBe(true);
    expect(isBatchOnSale('SOLD_OUT')).toBe(false);
    expect(isBatchOnSale('CANCELLED')).toBe(false);
  });
});

describe('isReserveOpen', () => {
  const batch = {
    publicReserveFrom: new Date('2026-12-16T07:30:00Z'),
    earlyReserveFrom: new Date('2026-12-16T07:20:00Z'),
  };
  it('opens for everyone at the public time', () => {
    expect(isReserveOpen(batch, new Date('2026-12-16T07:29:59Z'))).toBe(false);
    expect(isReserveOpen(batch, new Date('2026-12-16T07:30:00Z'))).toBe(true);
  });
  it('opens ten minutes sooner for members with early access', () => {
    expect(isReserveOpen(batch, new Date('2026-12-16T07:25:00Z'), true)).toBe(true);
    expect(isReserveOpen(batch, new Date('2026-12-16T07:25:00Z'), false)).toBe(false);
  });
});

describe('isOverdue', () => {
  const due = new Date('2026-12-20T03:00:00Z');
  const before = new Date(due.getTime() - 1000);

  it('takes a batch that never went into the oven off sale once its time comes', () => {
    expect(isOverdue({ status: 'PLANNED', scheduledOutAt: due }, before)).toBe(false);
    expect(isOverdue({ status: 'PLANNED', scheduledOutAt: due }, due)).toBe(true);
  });

  it('keeps a batch that is in the oven or out of it, however late', () => {
    for (const status of ['BAKING', 'OUT', 'SOLD_OUT'] as const) {
      expect(isOverdue({ status, scheduledOutAt: due }, due)).toBe(false);
    }
  });
});

describe('isFreshlyOut', () => {
  const out = new Date('2026-12-21T05:00:00Z');
  const at = (minutes: number) => new Date(out.getTime() + minutes * 60_000);

  it('is true for 30 minutes after the batch left the oven, then stops', () => {
    expect(isFreshlyOut({ status: 'OUT', outAt: out }, at(0))).toBe(true);
    expect(isFreshlyOut({ status: 'OUT', outAt: out }, at(29))).toBe(true);
    expect(isFreshlyOut({ status: 'OUT', outAt: out }, at(30))).toBe(false);
  });

  it('is false before the oven and for a batch with no time', () => {
    expect(isFreshlyOut({ status: 'BAKING', outAt: null }, at(1))).toBe(false);
    expect(isFreshlyOut({ status: 'OUT', outAt: null }, at(1))).toBe(false);
    expect(isFreshlyOut({ status: 'OUT', outAt: at(5) }, at(1))).toBe(false);
    // A clock a few seconds behind the server's still shows the badge.
    expect(isFreshlyOut({ status: 'OUT', outAt: out }, new Date(out.getTime() - 5000))).toBe(true);
  });

  it('still counts a batch that sold out while it was fresh', () => {
    expect(isFreshlyOut({ status: 'SOLD_OUT', outAt: out }, at(10))).toBe(true);
  });
});

describe('sortForKitchen', () => {
  it('puts the oven first, then what is next by time, then finished batches', () => {
    const batch = (id: string, status: BatchStatus, scheduledOutAt: string) => ({
      id,
      status,
      scheduledOutAt,
    });
    const sorted = sortForKitchen([
      batch('done', 'OUT', '2026-12-21T01:00:00Z'),
      batch('later', 'PLANNED', '2026-12-21T09:00:00Z'),
      batch('baking', 'BAKING', '2026-12-21T08:00:00Z'),
      batch('next', 'PLANNED', '2026-12-21T07:00:00Z'),
    ]);
    expect(sorted.map((b) => b.id)).toEqual(['baking', 'next', 'later', 'done']);
  });
});
