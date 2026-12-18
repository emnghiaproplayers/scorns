import {
  type StaffOrderAction,
  type StaffOrderDetail,
  type StaffOrderList,
  staffOrderDetailSchema,
  staffOrderListSchema,
} from '@scorns/shared/orders';
import { ApiError } from '@/services/admin-catalog';

async function call<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
    throw new ApiError(response.status, body?.error?.code ?? 'UNKNOWN');
  }
  return schema.parse(await response.json());
}

export const fetchStaffOrders = (): Promise<StaffOrderList> =>
  call('/admin/orders', staffOrderListSchema);

export const fetchStaffOrder = (code: string): Promise<StaffOrderDetail> =>
  call(`/admin/orders/${encodeURIComponent(code)}`, staffOrderDetailSchema);

export const actOnOrder = (code: string, action: StaffOrderAction): Promise<StaffOrderDetail> =>
  call(`/admin/orders/${encodeURIComponent(code)}/action`, staffOrderDetailSchema, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
