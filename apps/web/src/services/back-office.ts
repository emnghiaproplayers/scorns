import { type Dashboard, dashboardSchema } from '@scorns/shared/dashboard';
import {
  type NewStaff,
  type StaffList,
  type StaffUpdate,
  staffListSchema,
  staffMemberSchema,
} from '@scorns/shared/staff';
import { type StoreSettings, storeSettingsSchema } from '@scorns/shared/store';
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

export const STAFF_PER_PAGE = 10;

export const fetchDashboard = async (): Promise<Dashboard> =>
  dashboardSchema.parse(await call('/admin/dashboard'));

export const fetchStaff = async (page: number): Promise<StaffList> =>
  staffListSchema.parse(await call(`/admin/staff?page=${page}&pageSize=${STAFF_PER_PAGE}`));

export const addStaff = async (input: NewStaff) =>
  staffMemberSchema.parse(await call('/admin/staff', 'POST', input));

export const updateStaff = async (id: string, input: StaffUpdate) =>
  staffMemberSchema.parse(await call(`/admin/staff/${encodeURIComponent(id)}`, 'PATCH', input));

export const fetchSettings = async (): Promise<StoreSettings> =>
  storeSettingsSchema.parse(await call('/admin/settings'));

export const saveSettings = async (input: StoreSettings) =>
  storeSettingsSchema.parse(await call('/admin/settings', 'PUT', input));
