import { describe, expect, it } from 'vitest';
import {
  applyBatchAction,
  availableQty,
  defaultReserveWindows,
  isBatchEditable,
  isBatchOnSale,
  isReserveOpen,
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
