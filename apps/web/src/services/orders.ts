import {
  type Order,
  type OrderInput,
  type OrderVoucher,
  orderListSchema,
  orderSchema,
  voucherListSchema,
} from '@scorns/shared/orders';
import { ApiError } from '@/services/admin-catalog';

async function call(path: string, init?: RequestInit): Promise<Order> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
    throw new ApiError(response.status, body?.error?.code ?? 'UNKNOWN');
  }
  return orderSchema.parse(await response.json());
}

export const createOrder = (input: OrderInput) =>
  call('/orders', { method: 'POST', body: JSON.stringify(input) });

/** A page of the signed-in person's own orders, or null when nobody is signed in. */
export async function fetchMyOrders(query: { page?: number; pageSize?: number; code?: string }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) params.set(key, String(value));
  const response = await fetch(`/api/orders?${params}`, { cache: 'no-store' });
  if (response.status === 401) return null;
  if (!response.ok) throw new ApiError(response.status, 'UNKNOWN');
  return orderListSchema.parse(await response.json());
}

/** The signed-in person's usable vouchers, or null when nobody is signed in. */
export async function fetchMyVouchers(): Promise<OrderVoucher[] | null> {
  const response = await fetch('/api/vouchers', { cache: 'no-store' });
  if (response.status === 401) return null;
  if (!response.ok) throw new ApiError(response.status, 'UNKNOWN');
  return voucherListSchema.parse(await response.json()).items;
}

export const fetchOrder = (id: string) => call(`/orders/${id}`);
