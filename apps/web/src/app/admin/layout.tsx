import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LocaleProvider } from '@/components/locale-provider';
import { PageControls } from '@/components/page-controls';
import { QueryProvider } from '@/components/query-provider';
import { ThemeScript } from '@/components/theme-script';
import { fontVariables } from '@/lib/fonts';
import { getCurrentLocale } from '@/lib/request-locale';
import '../globals.css';

export const metadata: Metadata = { title: 'Scorns admin', robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const locale = await getCurrentLocale();

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <LocaleProvider initial={locale}>
          <PageControls />
          <QueryProvider>{children}</QueryProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
