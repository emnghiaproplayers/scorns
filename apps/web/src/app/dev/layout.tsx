import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ThemeScript } from '@/components/layout/theme-script';
import { ThemeSwitch } from '@/components/layout/theme-switch';
import { isDemoMode } from '@/utils/demo-mode';
import { fontVariables } from '@/utils/fonts';
import '@/styles/globals.css';

export const metadata: Metadata = { title: 'Scorns dev', robots: { index: false } };
// DEMO_MODE is read per request, never frozen at build time.
export const dynamic = 'force-dynamic';

export default function DevLayout({ children }: { children: ReactNode }) {
  if (!isDemoMode()) notFound();

  return (
    <html lang={DEFAULT_LOCALE} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <div className="fixed top-3 right-3">
          <ThemeSwitch label={messages[DEFAULT_LOCALE].common.switchTheme} />
        </div>
        {children}
      </body>
    </html>
  );
}
