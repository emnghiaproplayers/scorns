import { type Order, type OrderInput, orderSchema } from '@scorns/shared/orders';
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

export const fetchOrder = (id: string) => call(`/orders/${id}`);
