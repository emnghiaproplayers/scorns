import { type StoreSettings, storeSettingsSchema } from '@scorns/shared/store';
import { shopInfo } from '@/utils/shop-info';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

/** Opening hours and waiting times for server pages; the usual values when the API cannot say. */
export async function fetchStore(): Promise<StoreSettings> {
  try {
    const response = await fetch(`${apiOrigin}/store`, { next: { revalidate: 60 } });
    if (response.ok) return storeSettingsSchema.parse(await response.json());
  } catch {
    // Fall through: a page about the shop must still draw.
  }
  return { openingHours: shopInfo.hours, holdMinutes: 10, pickupGraceMinutes: 30 };
}

/** The same, asked from the browser; throws when the API cannot say. */
export async function fetchStoreInBrowser(): Promise<StoreSettings> {
  const response = await fetch('/api/store');
  if (!response.ok) throw new Error(`/store answered ${response.status}`);
  return storeSettingsSchema.parse(await response.json());
}
