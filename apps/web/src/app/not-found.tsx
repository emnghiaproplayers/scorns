import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ThemeScript } from '@/components/layout/theme-script';
import { Button } from '@/components/ui/button';
import { fontVariables } from '@/utils/fonts';
import { getCurrentLocale } from '@/utils/request-locale';
import '@/styles/globals.css';

/** For addresses that match no page at all. Pages inside the shop use their own not-found. */
export default async function NotFound() {
  const t = await getTranslations('shop.notFound');
  const locale = await getCurrentLocale();
  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
        <title>{t('title')}</title>
      </head>
      <body>
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <p className="text-6xl" aria-hidden="true">
            404
          </p>
          <h1 className="text-4xl">{t('title')}</h1>
          <p className="text-muted-foreground">{t('lead')}</p>
          <Button asChild>
            <Link href="/">{t('home')}</Link>
          </Button>
        </main>
      </body>
    </html>
  );
}
