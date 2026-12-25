import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageMotion } from '@/components/layout/page-motion';
import { Splash } from '@/components/layout/splash';
import { SplashScript, ThemeScript } from '@/components/layout/theme-script';
import { SiteFooter } from '@/components/shop/site-footer';
import { SiteHeader } from '@/components/shop/site-header';
import { LocaleProvider } from '@/providers/locale-provider';
import { QueryProvider } from '@/providers/query-provider';
import { ShopToasts } from '@/providers/shop-toasts';
import { fontVariables } from '@/utils/fonts';
import { getCurrentLocale } from '@/utils/request-locale';
import { siteUrl } from '@/utils/site-url';
import '@/styles/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Scorns', template: '%s · Scorns' },
  description: 'An artisan bakery in Da Nang',
};

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const locale = await getCurrentLocale();

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
        <SplashScript />
      </head>
      <body>
        <LocaleProvider initial={locale}>
          <Splash />
          <QueryProvider>
            <ShopToasts>
              <SiteHeader />
              <PageMotion>{children}</PageMotion>
              <SiteFooter />
            </ShopToasts>
          </QueryProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
