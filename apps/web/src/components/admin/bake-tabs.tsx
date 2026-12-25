'use client';

import { CalendarClock, ChefHat } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

const TABS = [
  { href: '/admin/kitchen', key: 'kitchen', icon: ChefHat },
  { href: '/admin/bakes', key: 'bakes', icon: CalendarClock },
] as const;

/** The oven's two pages as two large tabs. Links, so each keeps its own address. */
export function BakeTabs() {
  const t = useTranslations('admin');
  const pathname = usePathname();

  return (
    <nav
      aria-label={t('ovenTabs')}
      className="grid grid-cols-2 gap-1 rounded-xl border bg-muted/40 p-1"
    >
      {TABS.map(({ href, key, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className="flex min-h-14 items-center justify-center gap-2 rounded-lg px-3 text-center font-semibold text-muted-foreground hover:bg-card aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:shadow-soft"
        >
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}
