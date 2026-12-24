'use client';

import { useTranslations } from 'next-intl';
import { LanguageSwitch } from './language-switch';
import { ThemeSwitch } from './theme-switch';

/** The two switches every page carries, top right. */
export function PageControls() {
  const t = useTranslations('common');
  return (
    <div className="fixed top-3 right-3 z-40 flex gap-2 print:hidden">
      <ThemeSwitch label={t('switchTheme')} />
      <LanguageSwitch />
    </div>
  );
}
