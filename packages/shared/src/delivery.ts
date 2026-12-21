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

export type GeoPoint = z.infer<typeof geoPointSchema>;
export type DeliveryQuote = z.infer<typeof deliveryQuoteSchema>;
