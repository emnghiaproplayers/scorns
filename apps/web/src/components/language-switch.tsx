'use client';

import type { Locale } from '@scorns/shared/locales';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { LOCALE_COOKIE } from '@/lib/locale-cookie';

const oneYear = 60 * 60 * 24 * 365;

/** Shows the other language; pressing it keeps you on the same page. */
export function LanguageSwitch() {
  const t = useTranslations('common');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const other: Locale = locale === 'vi' ? 'en' : 'vi';

  function change() {
    // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser yet.
    document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=${oneYear}; samesite=lax`;
    const localised = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${other}`);
    if (localised === pathname) router.refresh();
    else router.push(`${localised}${window.location.search}`);
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="fixed top-3 right-3 h-11 min-w-11"
      aria-label={t('switchLanguage')}
      lang={other}
      onClick={change}
    >
      {other.toUpperCase()}
    </Button>
  );
}
