import { getTranslations } from 'next-intl/server';
import { ProductAdmin } from '@/components/admin/product-admin';

export default async function AdminProductsPage() {
  const t = await getTranslations('adminProducts');

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 pt-20">
      <h1 className="text-4xl">{t('title')}</h1>
      <ProductAdmin />
    </main>
  );
}
