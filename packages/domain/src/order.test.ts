import { describe, expect, it } from 'vitest';
import {
  canTransition,
  InvalidOrderTransition,
  isCustomerCancellable,
  newOrderCode,
  ORDER_STATUSES,
  orderTotals,
  STAFF_ORDER_ACTIONS,
  staffActionAllowed,
  stockEffectOf,
  transitionOrder,
} from './order';

describe('transitionOrder', () => {
  it('walks the pickup path', () => {
    const steps = [
      ['PENDING_PAYMENT', 'PAID'],
      ['PAID', 'PREPARING'],
      ['PREPARING', 'READY'],
      ['READY', 'PICKED_UP'],
    ] as const;
    for (const [from, to] of steps) {
      expect(transitionOrder(from, to)).toEqual({ fromStatus: from, toStatus: to });
    }
  });

  it('refuses jumps', () => {
    expect(() => transitionOrder('PENDING_PAYMENT', 'READY')).toThrow(InvalidOrderTransition);
    expect(() => transitionOrder('PAID', 'PICKED_UP')).toThrow(InvalidOrderTransition);
  });

  it('has no way out of a finished order', () => {
    for (const done of ['PICKED_UP', 'DELIVERED', 'CANCELLED', 'NO_SHOW', 'REFUNDED'] as const) {
      for (const to of ORDER_STATUSES)
        expect(canTransition(done, to), `${done}->${to}`).toBe(false);
    }
  });

  it('takes late money for an expired order, or flags a refund', () => {
    expect(canTransition('EXPIRED', 'PAID')).toBe(true);
    expect(canTransition('EXPIRED', 'NEEDS_REFUND')).toBe(true);
  });

  it('cannot be cancelled by the customer once paid, nor by anyone on the road', () => {
    for (const status of ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] as const) {
      expect(isCustomerCancellable(status), status).toBe(false);
    }
    expect(canTransition('OUT_FOR_DELIVERY', 'CANCELLED')).toBe(false);
    expect(isCustomerCancellable('PENDING_PAYMENT')).toBe(true);
  });
});

describe('orderTotals', () => {
  it('adds the lines and shipping, minus discount', () => {
    const lines = [
      { unitPriceVnd: 58_000, quantity: 2 },
      { unitPriceVnd: 45_000, quantity: 1 },
    ];
    expect(orderTotals(lines)).toEqual({
      subtotalVnd: 161_000,
      shippingVnd: 0,
      discountVnd: 0,
      totalVnd: 161_000,
    });
    expect(orderTotals(lines, 15_000, 10_000).totalVnd).toBe(166_000);
  });

  it('never lets the discount take the total below zero', () => {
    expect(orderTotals([{ unitPriceVnd: 10_000, quantity: 1 }], 0, 50_000)).toMatchObject({
      discountVnd: 10_000,
      totalVnd: 0,
    });
  });
});

describe('newOrderCode', () => {
  it('is six readable characters', () => {
    expect(newOrderCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
  it('follows the random source', () => {
    expect(newOrderCode(() => 0)).toBe('AAAAAA');
  });
});

describe('counter actions', () => {
  it('are all legal steps of the state machine', () => {
    for (const { from, to } of Object.values(STAFF_ORDER_ACTIONS)) {
      for (const status of from) expect(canTransition(status, to)).toBe(true);
    }
  });

  it('let staff cancel a paid order but not one that was handed over', () => {
    expect(staffActionAllowed('CANCEL', 'PAID')).toBe(true);
    expect(staffActionAllowed('CANCEL', 'READY')).toBe(true);
    expect(staffActionAllowed('CANCEL', 'PICKED_UP')).toBe(false);
    expect(staffActionAllowed('CANCEL', 'PENDING_PAYMENT')).toBe(false);
    expect(isCustomerCancellable('PAID')).toBe(false);
  });

  it('only sell or release portions when the food is handed over or missed', () => {
    expect(stockEffectOf('PICKED_UP')).toBe('SELL');
    expect(stockEffectOf('OUT_FOR_DELIVERY')).toBe('SELL');
    expect(stockEffectOf('DELIVERED')).toBeNull();
    expect(stockEffectOf('NO_SHOW')).toBe('RELEASE');
    expect(stockEffectOf('CANCELLED')).toBe('RELEASE');
    expect(stockEffectOf('PREPARING')).toBeNull();
    expect(stockEffectOf('READY')).toBeNull();
  });
});

describe('counter actions on a delivery order', () => {
  it('can be prepared and cancelled, but not handed over or marked a no-show', () => {
    expect(staffActionAllowed('PREPARE', 'PAID', 'DELIVERY')).toBe(true);
    expect(staffActionAllowed('CANCEL', 'READY', 'DELIVERY')).toBe(true);
    expect(staffActionAllowed('PICKUP', 'READY', 'DELIVERY')).toBe(false);
    expect(staffActionAllowed('NO_SHOW', 'READY', 'DELIVERY')).toBe(false);
  });
});
