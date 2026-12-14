import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { QueryProvider } from '@/components/query-provider';
import { fontVariables } from '@/lib/fonts';
import '../globals.css';

export const metadata: Metadata = { title: 'Scorns admin', robots: { index: false } };

// The back office has no language prefix yet; the language switch arrives with step 1.6.
export default function AdminLayout({ children }: { children: ReactNode }) {
  setRequestLocale(DEFAULT_LOCALE);

  return (
    <html lang={DEFAULT_LOCALE} className={fontVariables}>
      <body>
        <NextIntlClientProvider>
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
