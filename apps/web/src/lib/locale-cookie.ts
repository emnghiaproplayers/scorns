import { DEFAULT_LOCALE, LOCALES, type Locale } from '@scorns/shared/locales';

/** Remembers the chosen language; no page carries it in its address. */
export const LOCALE_COOKIE = 'scorns-locale';

/** Accepts only a known language, so a tampered cookie falls back to the default. */
export function readLocale(value: string | undefined): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}
