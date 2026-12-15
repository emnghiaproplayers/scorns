import type { Locale } from '@scorns/shared/locales';
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, readLocale } from './locale-cookie';

/** The language of the current request, from the language switch's cookie. */
export async function getCurrentLocale(): Promise<Locale> {
  return readLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}
