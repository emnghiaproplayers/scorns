'use client';

import type { UserRole } from '@scorns/shared/auth';
import {
  Bike,
  BookOpen,
  Calculator,
  CalendarClock,
  ChefHat,
  Croissant,
  House,
  type LucideIcon,
  ReceiptText,
  Settings,
  Truck,
  Users,
  Wheat,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

type Place = {
  href: string;
  key:
    | 'home'
    | 'orders'
    | 'delivery'
    | 'kitchen'
    | 'bakes'
    | 'products'
    | 'ingredients'
    | 'recipes'
    | 'costing'
    | 'staff'
    | 'settings'
    | 'shipperPages';
  icon: LucideIcon;
  roles: readonly UserRole[];
};

/** Every back-office page and who it is for. The server checks each page again. */
const PLACES: Place[] = [
  { href: '/admin', key: 'home', icon: House, roles: ['ADMIN'] },
  { href: '/admin/orders', key: 'orders', icon: ReceiptText, roles: ['ADMIN', 'COUNTER_STAFF'] },
  { href: '/admin/delivery', key: 'delivery', icon: Truck, roles: ['ADMIN', 'COUNTER_STAFF'] },
  { href: '/admin/kitchen', key: 'kitchen', icon: ChefHat, roles: ['ADMIN', 'BAKER'] },
  { href: '/admin/bakes', key: 'bakes', icon: CalendarClock, roles: ['ADMIN', 'BAKER'] },
  { href: '/admin/recipes', key: 'recipes', icon: BookOpen, roles: ['ADMIN', 'BAKER'] },
  { href: '/admin/costing', key: 'costing', icon: Calculator, roles: ['ADMIN'] },
  { href: '/admin/products', key: 'products', icon: Croissant, roles: ['ADMIN'] },
  { href: '/admin/ingredients', key: 'ingredients', icon: Wheat, roles: ['ADMIN'] },
  { href: '/admin/staff', key: 'staff', icon: Users, roles: ['ADMIN'] },
  { href: '/admin/settings', key: 'settings', icon: Settings, roles: ['ADMIN'] },
  { href: '/shipper', key: 'shipperPages', icon: Bike, roles: ['ADMIN', 'SHIPPER'] },
];

export const placesFor = (role: UserRole) => PLACES.filter((place) => place.roles.includes(role));

const isHere = (pathname: string, href: string) =>
  href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

const looks = {
  /** A row in the admin's dark sidebar. */
  side: 'flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold text-sm text-sidebar-muted hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground aria-[current=page]:bg-sidebar-active aria-[current=page]:text-sidebar-active-foreground',
  /** A pill in the staff's light top bar, and a row in its phone menu. */
  bar: 'flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-4 font-semibold text-muted-foreground text-sm hover:bg-muted/50 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground',
};

export function NavLinks({ role, look }: { role: UserRole; look: keyof typeof looks }) {
  const t = useTranslations('admin');
  const pathname = usePathname();

  return placesFor(role).map(({ href, key, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      className={looks[look]}
      aria-current={isHere(pathname, href) ? 'page' : undefined}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {t(key)}
    </Link>
  ));
}
