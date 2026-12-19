import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { shopInfo } from '@/utils/shop-info';

export async function SiteFooter() {
  const t = await getTranslations('shop.nav');
  return (
    <footer className="mt-16 border-t py-8 text-muted-foreground text-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-4">
        <span>
          © {new Date().getFullYear()} {shopInfo.name}
        </span>
        <Link href="/policies" className="underline-offset-4 hover:underline">
          {t('policies')}
        </Link>
        <Link href="/orders/track" className="underline-offset-4 hover:underline">
          {t('trackOrder')}
        </Link>
        <Link href="/contact" className="underline-offset-4 hover:underline">
          {t('contact')}
        </Link>
      </div>
    </footer>
  );
}
