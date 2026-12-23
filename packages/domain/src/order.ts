export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'READY',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'EXPIRED',
  'CANCELLED',
  'NO_SHOW',
  'NEEDS_REFUND',
  'REFUNDED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Minutes a customer has to pay before the held portions go back to the batch. */
export const HOLD_MINUTES = 10;
/** One customer cannot hold more than this many portions of the same batch in one order. */
export const MAX_PER_BATCH = 3;
/** Distinct batches in one order. */
export const MAX_ORDER_LINES = 10;

// The only legal moves (docs/diagrams/11-state-order.md). Customers may cancel only before paying;
// after that only staff can, and the customer is paid back with a voucher.
const moves: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'EXPIRED', 'CANCELLED'],
  PAID: ['PREPARING', 'CANCELLED', 'NEEDS_REFUND'],
  PREPARING: ['READY', 'CANCELLED', 'NEEDS_REFUND'],
  READY: ['PICKED_UP', 'OUT_FOR_DELIVERY', 'NO_SHOW', 'CANCELLED'],
  PICKED_UP: [],
  OUT_FOR_DELIVERY: ['DELIVERED', 'NEEDS_REFUND'],
  DELIVERED: [],
  // Money can still arrive after the hold ran out: the order is taken if stock remains.
  EXPIRED: ['PAID', 'NEEDS_REFUND'],
  CANCELLED: [],
  NO_SHOW: [],
  NEEDS_REFUND: ['REFUNDED'],
  REFUNDED: [],
};

export class InvalidOrderTransition extends Error {
  constructor(
    readonly from: OrderStatus,
    readonly to: OrderStatus,
  ) {
    super(`An order cannot go from ${from} to ${to}`);
  }
}

export const canTransition = (from: OrderStatus, to: OrderStatus): boolean =>
  moves[from].includes(to);

/**
 * The one place that decides whether an order may change status. Returns the history line to save,
 * or throws when the step is not allowed.
 */
export function transitionOrder(
  from: OrderStatus,
  to: OrderStatus,
): { fromStatus: OrderStatus; toStatus: OrderStatus } {
  if (!canTransition(from, to)) throw new InvalidOrderTransition(from, to);
  return { fromStatus: from, toStatus: to };
}

/** A customer may cancel only before paying; after the kitchen confirms nothing can be cancelled. */
export const isCustomerCancellable = (status: OrderStatus): boolean =>
  canTransition(status, 'CANCELLED') && status === 'PENDING_PAYMENT';

/** What the counter can do to an order. Each action is exactly one legal step of the state machine. */
export const STAFF_ORDER_ACTIONS = {
  PREPARE: { from: ['PAID'], to: 'PREPARING' },
  READY: { from: ['PREPARING'], to: 'READY' },
  PICKUP: { from: ['READY'], to: 'PICKED_UP' },
  NO_SHOW: { from: ['READY'], to: 'NO_SHOW' },
  CANCEL: { from: ['PAID', 'PREPARING', 'READY'], to: 'CANCELLED' },
} as const satisfies Record<string, { from: readonly OrderStatus[]; to: OrderStatus }>;
export type StaffOrderAction = keyof typeof STAFF_ORDER_ACTIONS;

/** How an order reaches the customer. */
export type Fulfillment = 'PICKUP' | 'DELIVERY';

/** Handing over at the counter and not showing up only make sense when the customer comes to us. */
const COUNTER_ONLY: readonly StaffOrderAction[] = ['PICKUP', 'NO_SHOW'];

/** True when the counter may take this action on an order in this status. */
export const staffActionAllowed = (
  action: StaffOrderAction,
  status: OrderStatus,
  fulfillment: Fulfillment = 'PICKUP',
): boolean =>
  (STAFF_ORDER_ACTIONS[action].from as readonly OrderStatus[]).includes(status) &&
  !(fulfillment === 'DELIVERY' && COUNTER_ONLY.includes(action));

/**
 * What a status change does to the batch numbers: handing the food over turns the held portions into
 * sold ones; a no-show or a cancellation lets them go back to the batch.
 */
export function stockEffectOf(to: OrderStatus): 'SELL' | 'RELEASE' | null {
  // Handed over at the counter, or carried out of the shop by a shipper.
  if (to === 'PICKED_UP' || to === 'OUT_FOR_DELIVERY') return 'SELL';
  if (to === 'NO_SHOW' || to === 'CANCELLED') return 'RELEASE';
  return null;
}

export type OrderLine = { unitPriceVnd: number; quantity: number };

/** Whole VND: goods, then shipping, minus discount. The total never goes below zero. */
export function orderTotals(
  lines: readonly OrderLine[],
  shippingVnd = 0,
  discountVnd = 0,
): { subtotalVnd: number; shippingVnd: number; discountVnd: number; totalVnd: number } {
  const subtotalVnd = lines.reduce((sum, line) => sum + line.unitPriceVnd * line.quantity, 0);
  const discount = Math.min(discountVnd, subtotalVnd + shippingVnd);
  return {
    subtotalVnd,
    shippingVnd,
    discountVnd: discount,
    totalVnd: subtotalVnd + shippingVnd - discount,
  };
}

// No 0/O/1/I so the code is easy to read out and type from a bank transfer note.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ORDER_CODE_LENGTH = 6;

/** A short code such as `K7Q2MX`. `random` returns [0, 1) and is injectable for tests. */
export function newOrderCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < ORDER_CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  }
  return code;
}
