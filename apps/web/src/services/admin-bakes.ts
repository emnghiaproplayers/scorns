import {
  type BakeBatch,
  type BakeBatchInput,
  type BakeBatchUpdate,
  type BatchAction,
  bakeBatchListSchema,
  bakeBatchSchema,
} from '@scorns/shared/bakes';
import { ApiError } from '@/services/admin-catalog';

async function call<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
    throw new ApiError(response.status, body?.error?.code ?? 'UNKNOWN');
  }
  return schema.parse(await response.json());
}

export const fetchBakes = async (date: string): Promise<BakeBatch[]> =>
  (await call(`/admin/bakes?date=${date}`, bakeBatchListSchema)).items;

export const createBake = (input: BakeBatchInput) =>
  call('/admin/bakes', bakeBatchSchema, { method: 'POST', body: JSON.stringify(input) });

export const updateBake = (id: string, input: BakeBatchUpdate) =>
  call(`/admin/bakes/${id}`, bakeBatchSchema, { method: 'PATCH', body: JSON.stringify(input) });

export const actOnBake = (id: string, action: BatchAction) =>
  call(`/admin/bakes/${id}/action`, bakeBatchSchema, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
