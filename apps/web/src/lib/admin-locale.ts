import { DEFAULT_LOCALE, type Locale } from '@scorns/shared/locales';
import { cookies } from 'next/headers';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { LOCALE_COOKIE } from './locale-cookie';

/** The back office has no language in its address; it follows the language switch's cookie. */
export async function applyAdminLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = hasLocale(routing.locales, saved) ? saved : DEFAULT_LOCALE;
  setRequestLocale(locale);
  return locale;
}
