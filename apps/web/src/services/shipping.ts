import {
  type DeliveryBoard,
  type DeliveryJob,
  deliveryBoardSchema,
  deliveryJobSchema,
  type MyDeliveries,
  myDeliveriesSchema,
  type NewShipper,
  type ShipperActionInput,
  shipperSchema,
  type ZonesInput,
} from '@scorns/shared/shipping';
import { ApiError } from '@/services/admin-catalog';

async function call(path: string, method = 'GET', body?: unknown): Promise<unknown> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as {
      error?: { code?: string };
    } | null;
    throw new ApiError(response.status, failure?.error?.code ?? 'UNKNOWN');
  }
  return response.json();
}

export const fetchDeliveryBoard = async (): Promise<DeliveryBoard> =>
  deliveryBoardSchema.parse(await call('/admin/delivery'));

export const assignShipper = async (code: string, shipperId: string): Promise<DeliveryJob> =>
  deliveryJobSchema.parse(
    await call(`/admin/delivery/${encodeURIComponent(code)}/assign`, 'POST', { shipperId }),
  );

export const saveZones = (input: ZonesInput) => call('/admin/delivery/zones', 'PUT', input);

export const addShipper = async (input: NewShipper) =>
  shipperSchema.parse(await call('/admin/shippers', 'POST', input));

export const fetchMyDeliveries = async (): Promise<MyDeliveries> =>
  myDeliveriesSchema.parse(await call('/shipper/deliveries'));

export const fetchMyDelivery = async (code: string): Promise<DeliveryJob> =>
  deliveryJobSchema.parse(await call(`/shipper/deliveries/${encodeURIComponent(code)}`));

export const actOnDelivery = async (
  code: string,
  input: ShipperActionInput,
): Promise<DeliveryJob> =>
  deliveryJobSchema.parse(
    await call(`/shipper/deliveries/${encodeURIComponent(code)}/action`, 'POST', input),
  );
