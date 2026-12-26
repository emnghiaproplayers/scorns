import { PackageSearch, Phone, ReceiptText, ScrollText } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { shopInfo } from '@/utils/shop-info';

export async function SiteFooter() {
  const t = await getTranslations('shop.nav');
  return (
    <footer className="mt-16 border-t py-8 text-muted-foreground text-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4">
        <span>
          © {new Date().getFullYear()} {shopInfo.name}
        </span>
        <Link
          href="/policies"
          className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
        >
          <ScrollText className="size-4" aria-hidden="true" />
          {t('policies')}
        </Link>
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
        >
          <ReceiptText className="size-4" aria-hidden="true" />
          {t('myOrders')}
        </Link>
        <Link
          href="/orders/track"
          className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
        >
          <PackageSearch className="size-4" aria-hidden="true" />
          {t('trackOrder')}
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
        >
          <Phone className="size-4" aria-hidden="true" />
          {t('contact')}
        </Link>
      </div>
    </footer>
  );
}
