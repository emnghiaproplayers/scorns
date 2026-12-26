import { z } from 'zod';
import { localizedTextSchema } from './catalog';
import { deliveryAddressSchema, orderDeliverySchema } from './delivery';
import { pageQuerySchema } from './pages';

export const fulfillmentSchema = z.enum(['PICKUP', 'DELIVERY']);

// Hand-written to match ORDER_STATUSES in @scorns/domain: shared holds only contracts, not rules.
export const ORDER_STATUS_VALUES = [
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
export const orderStatusSchema = z.enum(ORDER_STATUS_VALUES);

/** What the customer asks for: portions of specific batches. Prices come from the server. */
export const orderInputSchema = z.object({
  items: z
    .array(
      z.object({
        bakeBatchId: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(20),
  /** Present when the customer wants it brought to them; otherwise they collect it. */
  delivery: deliveryAddressSchema.optional(),
  /** One of the customer's own vouchers, to take off the price. */
  voucherCode: z.string().min(1).max(32).optional(),
  /** A later time the customer would like it (ISO 8601). */
  requestedAt: z.iso.datetime().optional(),
});

export const orderItemSchema = z.object({
  bakeBatchId: z.string(),
  productSlug: z.string(),
  productName: localizedTextSchema,
  quantity: z.number().int(),
  unitPriceVnd: z.number().int(),
  /** When the batch is due out of the oven (ISO 8601). */
  scheduledOutAt: z.string(),
});

/** How to pay this order by bank transfer. */
export const paymentIntentSchema = z.object({
  qrUrl: z.string(),
  transferNote: z.string(),
  accountNumber: z.string(),
  bankCode: z.string(),
  amountVnd: z.number().int(),
});

/** Money off a later order, given back for one the customer did not get. */
export const orderVoucherSchema = z.object({
  code: z.string(),
  valueVnd: z.number().int(),
  /** ISO 8601. */
  expiresAt: z.string(),
});

/** The signed-in customer's vouchers that can still be used. */
export const voucherListSchema = z.object({ items: z.array(orderVoucherSchema) });

export const orderSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: orderStatusSchema,
  fulfillment: fulfillmentSchema,
  requestedAt: z.string().nullable(),
  delivery: orderDeliverySchema.nullable(),
  items: z.array(orderItemSchema),
  subtotalVnd: z.number().int(),
  shippingVnd: z.number().int(),
  discountVnd: z.number().int(),
  totalVnd: z.number().int(),
  /** Until when the portions are held for payment (ISO 8601). */
  holdExpiresAt: z.string().nullable(),
  /** Set when the shop paid the order back: cancelled by staff or not collected. */
  voucher: orderVoucherSchema.nullable(),
  createdAt: z.string(),
  /** Only while the order waits for money and payments are switched on. */
  payment: paymentIntentSchema.nullable(),
  /** Lets the page listen for the payment over the socket. */
  watchToken: z.string().nullable(),
});

export const orderListSchema = z.object({
  items: z.array(orderSchema),
  /** How many match over all pages. */
  total: z.number().int(),
});

export const orderQuerySchema = pageQuerySchema.extend({
  /** One order by the code on the receipt; still only the caller's own. */
  code: z.string().trim().min(1).max(16).optional(),
});
export type OrderQuery = z.infer<typeof orderQuerySchema>;

export const STAFF_ORDER_ACTION_VALUES = [
  'PREPARE',
  'READY',
  'PICKUP',
  'NO_SHOW',
  'CANCEL',
] as const;
export const staffOrderActionSchema = z.enum(STAFF_ORDER_ACTION_VALUES);
export const staffOrderActionBodySchema = z.object({ action: staffOrderActionSchema });

/** An order as the counter sees it: who it is for, what is in it, and where it stands. */
export const staffOrderSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: orderStatusSchema,
  fulfillment: fulfillmentSchema,
  requestedAt: z.string().nullable(),
  delivery: orderDeliverySchema.nullable(),
  items: z.array(orderItemSchema),
  totalVnd: z.number().int(),
  createdAt: z.string(),
  /** Until when the portions wait for the customer after the batch is out (ISO 8601). */
  pickupDeadline: z.string().nullable(),
  customerName: z.string(),
});

export const staffOrderDetailSchema = staffOrderSchema.extend({
  history: z.array(
    z.object({
      fromStatus: orderStatusSchema.nullable(),
      toStatus: orderStatusSchema,
      /** Who did it; SYSTEM is a payment or the expiry sweep. */
      actor: z.enum(['CUSTOMER', 'STAFF', 'SHIPPER', 'SYSTEM']),
      createdAt: z.string(),
    }),
  ),
});

export const staffOrderListSchema = z.object({
  items: z.array(staffOrderSchema),
  /** Lets the board listen for new orders over the socket for a while. */
  watchToken: z.string().nullable(),
});

export type StaffOrderAction = z.infer<typeof staffOrderActionSchema>;
export type StaffOrder = z.infer<typeof staffOrderSchema>;
export type StaffOrderDetail = z.infer<typeof staffOrderDetailSchema>;
export type StaffOrderList = z.infer<typeof staffOrderListSchema>;
export type OrderVoucher = z.infer<typeof orderVoucherSchema>;
export type OrderInput = z.infer<typeof orderInputSchema>;
export type Order = z.infer<typeof orderSchema>;
