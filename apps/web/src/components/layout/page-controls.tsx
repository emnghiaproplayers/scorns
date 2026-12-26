'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/utils/cn';
import { LanguageSwitch } from './language-switch';
import { ThemeSwitch } from './theme-switch';

/** The two switches every page carries: in the header where there is one, else floating top right. */
export function PageControls({
  inline = false,
  className,
}: {
  inline?: boolean;
  className?: string;
}) {
  const t = useTranslations('common');
  return (
    <div
      className={cn(
        'flex gap-1 sm:gap-2 print:hidden',
        !inline && 'fixed top-3 right-3 z-40',
        className,
      )}
    >
      <ThemeSwitch label={t('switchTheme')} />
      <LanguageSwitch />
    </div>
  );
}
