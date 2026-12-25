import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CartView } from '@/components/shop/cart-view';
import { isDemoMode } from '@/utils/demo-mode';

// DEMO_MODE decides whether guests can order with a phone code, so it is read per request.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('cart');
  // A private page: nothing to index.
  return { title: t('title'), robots: { index: false } };
}

export default async function CartPage() {
  const t = await getTranslations('cart');
  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <h1 className="text-4xl">{t('title')}</h1>
      <CartView phoneEnabled={isDemoMode()} />
    </main>
  );
}
