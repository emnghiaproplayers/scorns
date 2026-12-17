'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCart } from '@/services/cart';

/** "Cart (3)" in the header; the count is the number of portions held in this browser's cart. */
export function CartLink() {
  const t = useTranslations('shop.nav');
  const count = useCart().reduce((sum, line) => sum + line.quantity, 0);
  return (
    <Link href="/cart" className="underline-offset-4 hover:underline">
      {count > 0 ? t('cartCount', { count }) : t('cart')}
    </Link>
  );
}
