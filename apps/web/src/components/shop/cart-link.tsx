'use client';

import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCart } from '@/services/cart';
import { CART_TARGET } from '@/utils/fly-to-cart';

/** "Cart (3)" in the header; the count is the number of portions held in this browser's cart. */
export function CartLink() {
  const t = useTranslations('shop.nav');
  const count = useCart().reduce((sum, line) => sum + line.quantity, 0);
  const label = count > 0 ? t('cartCount', { count }) : t('cart');
  return (
    <Link
      href="/cart"
      {...{ [CART_TARGET]: '' }}
      aria-label={label}
      title={label}
      className="relative grid size-11 place-items-center rounded-lg hover:bg-muted/60"
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {count > 0 && (
        // A new key replays the pop every time the number changes.
        <span
          key={count}
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 grid h-5 min-w-5 animate-bump place-items-center rounded-full bg-primary px-1 font-semibold text-primary-foreground text-xs tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
