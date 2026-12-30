import { getTranslations } from 'next-intl/server';
import { RecipeList } from '@/components/admin/recipe-list';
import { requireRole } from '@/services/server-session';

export default async function RecipesPage() {
  // Bakers read recipes, the admin also writes them.
  const user = await requireRole(['ADMIN', 'BAKER']);
  const t = await getTranslations('recipes');

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <RecipeList canEdit={user.role === 'ADMIN'} />
    </main>
  );
}
