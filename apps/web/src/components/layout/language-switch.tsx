'use client';

import type { Locale } from '@scorns/shared/locales';
import { Globe } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useChangeLocale } from '@/providers/locale-provider';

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
      className="h-11 w-11 sm:w-16"
      // The name starts with the visible text, so voice control ("click EN") works.
      aria-label={`${other.toUpperCase()}: ${t('switchLanguage')}`}
      lang={other}
      onClick={() => changeLocale(other)}
    >
      <Globe className="hidden sm:block" aria-hidden="true" />
      {other.toUpperCase()}
    </Button>
  );
}
