import { Croissant, Flame, Phone, Store } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AccountLink } from '@/components/layout/account-link';
import { PageControls } from '@/components/layout/page-controls';
import { CartLink } from '@/components/shop/cart-link';
import { MobileNav } from '@/components/shop/mobile-nav';

/** The bar every customer page carries; it stays at the top while the page scrolls. */
export async function SiteHeader() {
  const t = await getTranslations('shop.nav');
  const links = [
    ['/menu', t('menu'), Croissant],
    ['/oven', t('oven'), Flame],
    ['/about', t('about'), Store],
    ['/contact', t('contact'), Phone],
  ] as const;
  const items = links.map(([href, label, Icon]) => (
    <Link
      key={href}
      href={href}
      className="group inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 font-semibold text-sm hover:bg-muted/60 max-md:min-h-12 max-md:gap-3 max-md:text-base md:max-lg:px-2"
    >
      <Icon
        className="size-4 text-ring transition-transform group-hover:-rotate-12 group-hover:scale-110"
        aria-hidden="true"
      />
      {label}
    </Link>
  ));

  return (
    <header className="sticky top-0 z-30 border-b bg-card/90 shadow-soft backdrop-blur print:static">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t('skip')}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-2 sm:px-4 lg:gap-4">
        <MobileNav openLabel={t('openMenu')} closeLabel={t('closeMenu')}>
          <nav aria-label={t('label')} className="flex flex-col p-2">
            {items}
            <AccountLink showName />
          </nav>
        </MobileNav>
        <Link href="/" className="inline-flex items-center gap-2 font-heading text-xl sm:text-2xl">
          <Croissant className="size-6 text-ring sm:size-7" aria-hidden="true" />
          Scorns
        </Link>
        <nav aria-label={t('label')} className="hidden gap-1 md:flex">
          {items}
        </nav>
        <div className="ml-auto flex items-center gap-1 text-sm">
          <CartLink />
          <span className="max-md:hidden">
            <AccountLink />
          </span>
          <PageControls inline />
        </div>
      </div>
    </header>
  );
}
