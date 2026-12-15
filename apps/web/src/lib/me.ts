import { type Me, meSchema } from '@scorns/shared/auth';

/** Asks the API who is signed in; `null` means nobody. */
export async function fetchMe(): Promise<Me | null> {
  const response = await fetch('/api/me');
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`/me failed with ${response.status}`);
  return meSchema.parse(await response.json());
}
