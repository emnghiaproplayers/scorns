'use client';

import type { Locale } from '@scorns/shared/locales';
import { useLocale, useTranslations } from 'next-intl';
import { useChangeLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';

/** Shows the other language; pressing it swaps the text in place. */
export function LanguageSwitch() {
  const t = useTranslations('common');
  const locale = useLocale() as Locale;
  const changeLocale = useChangeLocale();
  const other: Locale = locale === 'vi' ? 'en' : 'vi';

  return (
    <Button
      variant="outline"
      size="sm"
      className="h-11 min-w-11"
      aria-label={t('switchLanguage')}
      lang={other}
      onClick={() => changeLocale(other)}
    >
      {other.toUpperCase()}
    </Button>
  );
}
