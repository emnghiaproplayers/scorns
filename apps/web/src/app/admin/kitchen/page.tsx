import { getTranslations } from 'next-intl/server';
import { BakeTabs } from '@/components/admin/bake-tabs';
import { KitchenBoard } from '@/components/admin/kitchen-board';
import { requireRole } from '@/services/server-session';

export default async function KitchenPage() {
  // The people who bake: bakers and the admin. Everyone else is sent away before anything is drawn.
  await requireRole(['ADMIN', 'BAKER']);
  const t = await getTranslations('kitchen');

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <BakeTabs />
      <h1 className="text-4xl">{t('title')}</h1>
      <KitchenBoard apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'} />
    </main>
  );
}
