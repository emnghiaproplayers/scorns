import { getTranslations } from 'next-intl/server';
import { IngredientAdmin } from '@/components/admin/ingredient-admin';
import { requireAdmin } from '@/services/server-session';

export default async function AdminIngredientsPage() {
  await requireAdmin();
  const t = await getTranslations('ingredients');

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <IngredientAdmin />
    </main>
  );
}
