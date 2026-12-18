import { getTranslations } from 'next-intl/server';
import { BakeAdmin } from '@/components/admin/bake-admin';
import { requireRole } from '@/services/server-session';

export default async function AdminBakesPage() {
  // Bakers and the admin plan the oven; everyone else is sent away before anything is drawn.
  await requireRole(['ADMIN', 'BAKER']);
  const t = await getTranslations('adminBakes');

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 pt-20">
      <h1 className="text-4xl">{t('title')}</h1>
      <BakeAdmin />
    </main>
  );
}
