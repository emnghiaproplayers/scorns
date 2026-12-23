import { z } from 'zod';
import { localizedTextSchema } from './catalog';
import { deliveryZoneSchema } from './delivery';
import { orderStatusSchema } from './orders';

export const deliveryStatusSchema = z.enum(['PENDING', 'ASSIGNED', 'ON_THE_WAY', 'DELIVERED']);

export const shipperSchema = z.object({ id: z.string(), name: z.string() });

/** One delivery as the counter and the shipper see it. */
export const deliveryJobSchema = z.object({
  code: z.string(),
  orderStatus: orderStatusSchema,
  status: deliveryStatusSchema,
  addressText: z.string(),
  lat: z.number(),
  lng: z.number(),
  distanceKm: z.number(),
  contactName: z.string(),
  contactPhone: z.string(),
  note: z.string().nullable(),
  /** What the shipper wrote when handing it over. */
  deliveredNote: z.string().nullable(),
  items: z.array(z.object({ productName: localizedTextSchema, quantity: z.number().int() })),
  totalVnd: z.number().int(),
  /** When the last batch is due out (ISO 8601). */
  readyAt: z.string(),
  requestedAt: z.string().nullable(),
  shipper: shipperSchema.nullable(),
});

export const deliveryBoardSchema = z.object({
  items: z.array(deliveryJobSchema),
  shippers: z.array(shipperSchema),
  zones: z.array(deliveryZoneSchema),
  watchToken: z.string().nullable(),
});

export const myDeliveriesSchema = z.object({
  items: z.array(deliveryJobSchema),
  watchToken: z.string().nullable(),
});

export const assignShipperSchema = z.object({ shipperId: z.string().min(1).max(64) });

export const shipperActionSchema = z.object({
  action: z.enum(['PICK_UP', 'DELIVER']),
  note: z.string().trim().max(200).optional(),
});

export const zonesInputSchema = z.object({
  zones: z
    .array(
      z.object({ toKm: z.number().positive(), feeVnd: z.number().int().min(0).max(1_000_000) }),
    )
    .min(1)
    .max(6),
});

export const newShipperSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.email().max(120),
  password: z.string().min(10).max(128),
});

export type DeliveryJob = z.infer<typeof deliveryJobSchema>;
export type DeliveryBoard = z.infer<typeof deliveryBoardSchema>;
export type MyDeliveries = z.infer<typeof myDeliveriesSchema>;
export type ShipperActionInput = z.infer<typeof shipperActionSchema>;
export type ZonesInput = z.infer<typeof zonesInputSchema>;
export type NewShipper = z.infer<typeof newShipperSchema>;
export type Shipper = z.infer<typeof shipperSchema>;
