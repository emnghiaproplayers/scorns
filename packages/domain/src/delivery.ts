export type GeoPoint = { lat: number; lng: number };

/** A ring around the shop: from `fromKm` (included) up to `toKm` (not included), with its fee. */
export type DeliveryZone = { fromKm: number; toKm: number; feeVnd: number };

/** Defaults from the business rules (docs/plan.md §9.4); the admin can change them later. */
export const DEFAULT_DELIVERY_ZONES: readonly DeliveryZone[] = [
  { fromKm: 0, toKm: 3, feeVnd: 15_000 },
  { fromKm: 3, toKm: 7, feeVnd: 25_000 },
  { fromKm: 7, toKm: 12, feeVnd: 40_000 },
];

/** Customers may ask for delivery only when the food is out, or comes out, within this many minutes. */
export const DELIVERY_FRESH_MINUTES = 30;

const EARTH_RADIUS_KM = 6371.0088;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance over the earth's surface (Haversine), in kilometres. */
export function haversineKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** The ring a distance falls in, or null when it is beyond the last one. */
export function zoneFor(distanceKm: number, zones: readonly DeliveryZone[]): DeliveryZone | null {
  return zones.find((zone) => distanceKm >= zone.fromKm && distanceKm < zone.toKm) ?? null;
}

export type DeliveryQuote = {
  /** Rounded to 0.1 km for display; the zone is chosen on the exact distance. */
  distanceKm: number;
  deliverable: boolean;
  feeVnd: number | null;
  zone: DeliveryZone | null;
};

/** Where the shop delivers and at what price, for one address. */
export function quoteDelivery(
  shop: GeoPoint,
  address: GeoPoint,
  zones: readonly DeliveryZone[],
): DeliveryQuote {
  const exact = haversineKm(shop, address);
  const zone = zoneFor(exact, zones);
  return {
    distanceKm: Math.round(exact * 10) / 10,
    deliverable: zone !== null,
    feeVnd: zone?.feeVnd ?? null,
    zone,
  };
}

/**
 * Delivery is offered only while the food is hot: every batch in the order must be out of the oven,
 * or come out within `DELIVERY_FRESH_MINUTES`.
 */
export function canDeliverBatches(
  scheduledOutAt: readonly Date[],
  now: Date,
  freshMinutes = DELIVERY_FRESH_MINUTES,
): boolean {
  const limit = now.getTime() + freshMinutes * 60_000;
  return scheduledOutAt.every((at) => at.getTime() <= limit);
}
