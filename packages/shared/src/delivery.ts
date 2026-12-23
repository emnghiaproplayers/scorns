import { z } from 'zod';

/** A point on the map the customer picked. Vietnam sits well inside these bounds. */
export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const deliveryZoneSchema = z.object({
  fromKm: z.number(),
  toKm: z.number(),
  feeVnd: z.number().int(),
});

/** What delivering to a point costs, worked out by the API from the shop's rings. */
export const deliveryQuoteSchema = z.object({
  distanceKm: z.number(),
  deliverable: z.boolean(),
  feeVnd: z.number().int().nullable(),
  zone: deliveryZoneSchema.nullable(),
  /** Furthest the shop delivers, so the page can say "up to 12 km". */
  maxKm: z.number(),
});

/** Where to take the order and who to call there. */
export const deliveryAddressSchema = geoPointSchema.extend({
  street: z.string().trim().min(3).max(120),
  ward: z.string().trim().min(2).max(80),
  contactName: z.string().trim().min(1).max(60),
  contactPhone: z.string().trim().min(8).max(20),
  note: z.string().trim().max(200).optional(),
});

/** An address as saved with the order. */
export const orderDeliverySchema = z.object({
  addressText: z.string(),
  contactName: z.string(),
  contactPhone: z.string(),
  note: z.string().nullable(),
  distanceKm: z.number(),
});

/** The shop on the map and its rings, so the page can draw them. */
export const deliveryAreaSchema = z.object({
  shop: geoPointSchema,
  zones: z.array(deliveryZoneSchema),
});

export type DeliveryAddress = z.infer<typeof deliveryAddressSchema>;
export type DeliveryArea = z.infer<typeof deliveryAreaSchema>;
export type OrderDelivery = z.infer<typeof orderDeliverySchema>;
export type DeliveryZone = z.infer<typeof deliveryZoneSchema>;
export type GeoPoint = z.infer<typeof geoPointSchema>;
export type DeliveryQuote = z.infer<typeof deliveryQuoteSchema>;
