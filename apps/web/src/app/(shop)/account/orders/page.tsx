import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { MyOrders } from '@/components/shop/my-orders';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('myOrders');
  return { title: t('title'), robots: { index: false } };
}

export default async function MyOrdersPage() {
  const t = await getTranslations('myOrders');
  return (
    <main id="content" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-4xl">{t('title')}</h1>
      <MyOrders />
    </main>
  );
}
