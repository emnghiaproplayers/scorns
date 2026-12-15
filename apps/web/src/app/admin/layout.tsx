import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitch } from '@/components/language-switch';
import { QueryProvider } from '@/components/query-provider';
import { applyAdminLocale } from '@/lib/admin-locale';
import { fontVariables } from '@/lib/fonts';
import '../globals.css';

export const metadata: Metadata = { title: 'Scorns admin', robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const locale = await applyAdminLocale();

  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <NextIntlClientProvider>
          <LanguageSwitch />
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
