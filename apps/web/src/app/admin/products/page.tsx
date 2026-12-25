import { getTranslations } from 'next-intl/server';
import { ProductAdmin } from '@/components/admin/product-admin';
import { requireAdmin } from '@/services/server-session';

export default async function AdminProductsPage() {
  // Layouts are not re-run on in-app navigation, so each private page checks for itself too.
  await requireAdmin();
  const t = await getTranslations('adminProducts');

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <ProductAdmin />
    </main>
  );
}
