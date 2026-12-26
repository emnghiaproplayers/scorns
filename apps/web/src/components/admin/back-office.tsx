'use client';

import type { Me } from '@scorns/shared/auth';
import { Croissant } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { NavLinks, placesFor } from '@/components/admin/nav-links';
import { SignOutButton } from '@/components/admin/sign-out-button';
import { PageControls } from '@/components/layout/page-controls';
import { MobileNav } from '@/components/shop/mobile-nav';

function Brand({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2">
      <Croissant className="size-6 shrink-0" aria-hidden="true" />
      <span className="font-heading text-xl">Scorns</span>
      <span className="whitespace-nowrap rounded-full border border-current px-2 py-0.5 max-sm:hidden font-semibold text-[0.65rem] uppercase tracking-wider">
        {label}
      </span>
    </p>
  );
}

/**
 * The frame around every back-office page. The admin gets a dark sidebar with everything in it;
 * the people on the floor get a light top bar with only their own pages.
 */
export function BackOffice({ user, children }: { user: Me; children: ReactNode }) {
  const t = useTranslations('admin');
  const menu = useTranslations('shop.nav');
  const role = t(`roles.${user.role}`);

  if (user.role === 'ADMIN') {
    return (
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen flex-col gap-6 overflow-y-auto bg-sidebar p-4 text-sidebar-foreground lg:flex print:hidden">
          <Brand label={role} />
          <nav aria-label={t('mainNav')} className="flex flex-col gap-1">
            <NavLinks role={user.role} look="side" />
          </nav>
          <div className="mt-auto flex flex-col gap-3 border-sidebar-foreground/20 border-t pt-4 text-foreground">
            <p className="truncate font-semibold text-sidebar-foreground text-sm">{user.name}</p>
            {/* In the sidebar the two share the width of the sign-out button below them. */}
            <PageControls inline className="[&>*]:flex-1" />
            <SignOutButton />
          </div>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-sidebar px-3 text-sidebar-foreground lg:hidden print:hidden">
            <MobileNav
              openLabel={menu('openMenu')}
              closeLabel={menu('closeMenu')}
              className="lg:hidden"
            >
              <nav aria-label={t('mainNav')} className="flex flex-col gap-1 p-3 text-foreground">
                <NavLinks role={user.role} look="bar" />
              </nav>
            </MobileNav>
            <Brand label={role} />
            <div className="ml-auto flex items-center gap-2 text-foreground">
              <PageControls inline />
              <SignOutButton compact />
            </div>
          </header>
          {children}
        </div>
      </div>
    );
  }

  // Bakers switch between their two pages with the tabs on the page itself.
  const showNav = user.role !== 'BAKER' && placesFor(user.role).length > 1;
  return (
    <>
      <header className="sticky top-0 z-30 border-primary border-b-4 bg-card print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
          <Brand label={role} />
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-muted-foreground text-sm md:inline">{user.name}</span>
            <PageControls inline />
            <SignOutButton compact />
          </div>
          {showNav && (
            <nav aria-label={t('mainNav')} className="flex w-full gap-1 overflow-x-auto">
              <NavLinks role={user.role} look="bar" />
            </nav>
          )}
        </div>
      </header>
      {children}
    </>
  );
}
