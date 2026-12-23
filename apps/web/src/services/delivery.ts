import {
  type DeliveryArea,
  type DeliveryQuote,
  deliveryAreaSchema,
  deliveryQuoteSchema,
  type GeoPoint,
} from '@scorns/shared/delivery';
import { ApiError } from '@/services/admin-catalog';

export async function fetchDeliveryArea(): Promise<DeliveryArea> {
  const response = await fetch('/api/delivery/area');
  if (!response.ok) throw new ApiError(response.status, 'UNKNOWN');
  return deliveryAreaSchema.parse(await response.json());
}

export async function fetchDeliveryQuote(point: GeoPoint): Promise<DeliveryQuote> {
  const response = await fetch('/api/delivery/quote', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(point),
  });
  if (!response.ok) throw new ApiError(response.status, 'UNKNOWN');
  return deliveryQuoteSchema.parse(await response.json());
}

/** Da Nang's wards, from a free public list of Vietnam's administrative units (names only). */
const WARDS_URL = 'https://provinces.open-api.vn/api/v2/p/48?depth=2';

export async function fetchWards(): Promise<string[]> {
  const response = await fetch(WARDS_URL);
  if (!response.ok) throw new Error('Ward list unavailable');
  const body = (await response.json()) as { wards?: { name?: unknown }[] };
  // "Đặc khu" entries are offshore island zones: the shop cannot deliver there.
  const names = (body.wards ?? []).flatMap((ward) =>
    typeof ward.name === 'string' && !ward.name.startsWith('Đặc khu') ? [ward.name] : [],
  );
  if (names.length === 0) throw new Error('Ward list unavailable');
  return names.sort((a, b) => a.localeCompare(b, 'vi'));
}
