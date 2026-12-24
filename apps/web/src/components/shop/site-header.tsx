import { Croissant, Flame, Phone, Store } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AccountLink } from '@/components/layout/account-link';
import { CartLink } from '@/components/shop/cart-link';

/** The navigation every customer page carries. The language and theme switches float on top of it. */
export async function SiteHeader() {
  const t = await getTranslations('shop.nav');
  const links = [
    ['/menu', t('menu'), Croissant],
    ['/oven', t('oven'), Flame],
    ['/about', t('about'), Store],
    ['/contact', t('contact'), Phone],
  ] as const;

  return (
    <header className="border-b bg-card/80 shadow-soft backdrop-blur">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t('skip')}
      </a>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 pr-32">
        <Link href="/" className="inline-flex items-center gap-2 font-heading text-2xl">
          <Croissant className="size-7 text-ring" aria-hidden="true" />
          Scorns
        </Link>
        <nav
          aria-label={t('label')}
          className="flex flex-wrap gap-1 max-lg:order-last max-lg:w-full"
        >
          {links.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-semibold text-sm hover:bg-muted/60"
            >
              <Icon
                className="size-4 text-ring transition-transform group-hover:-rotate-12 group-hover:scale-110"
                aria-hidden="true"
              />
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 text-sm">
          <CartLink />
          <AccountLink />
        </div>
      </div>
    </header>
  );
}
