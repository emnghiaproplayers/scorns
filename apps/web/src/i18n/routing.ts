import { DEFAULT_LOCALE, LOCALES } from '@scorns/shared/locales';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // Vietnamese is the default; do not switch based on the browser language.
  localeDetection: false,
});
