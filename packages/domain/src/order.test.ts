import { describe, expect, it } from 'vitest';
import {
  canTransition,
  InvalidOrderTransition,
  isCustomerCancellable,
  newOrderCode,
  ORDER_STATUSES,
  orderTotals,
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

  it('cannot be cancelled once the kitchen has confirmed it', () => {
    for (const status of ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] as const) {
      expect(canTransition(status, 'CANCELLED'), status).toBe(false);
      expect(isCustomerCancellable(status), status).toBe(false);
    }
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
