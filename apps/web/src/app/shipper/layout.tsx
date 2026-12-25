import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BackOffice } from '@/components/admin/back-office';
import { PageMotion } from '@/components/layout/page-motion';
import { ThemeScript } from '@/components/layout/theme-script';
import { LocaleProvider } from '@/providers/locale-provider';
import { QueryProvider } from '@/providers/query-provider';
import { requireRole } from '@/services/server-session';
import { fontVariables } from '@/utils/fonts';
import { getCurrentLocale } from '@/utils/request-locale';
import '@/styles/globals.css';

export const metadata: Metadata = { title: 'Scorns shipper', robots: { index: false } };

export default async function ShipperLayout({ children }: { children: ReactNode }) {
  // Only shippers, and the admin, get these pages drawn.
  const user = await requireRole(['SHIPPER', 'ADMIN']);
  const locale = await getCurrentLocale();

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <LocaleProvider initial={locale}>
          <QueryProvider>
            <BackOffice user={user}>
              <PageMotion>{children}</PageMotion>
            </BackOffice>
          </QueryProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
