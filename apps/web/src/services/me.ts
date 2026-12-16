import { type Me, meSchema, type ProfileUpdate } from '@scorns/shared/auth';
import { WELCOME_COOKIE } from '@/utils/locale-cookie';

/** Asks the API who is signed in; `null` means nobody. */
export async function fetchMe(): Promise<Me | null> {
  const response = await fetch('/api/me');
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`/me failed with ${response.status}`);
  return meSchema.parse(await response.json());
}

/** Remembers, in this browser, that the welcome page has been dealt with. */
export function rememberWelcomeDone() {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser yet.
  document.cookie = `${WELCOME_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

export const welcomeDone = () => document.cookie.split('; ').includes(`${WELCOME_COOKIE}=1`);

export class SaveError extends Error {}

/** Saves the name and language through the API. */
export async function saveProfile(input: ProfileUpdate): Promise<Me> {
  const response = await fetch('/api/me', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new SaveError(`PATCH /me failed with ${response.status}`);
  return meSchema.parse(await response.json());
}
