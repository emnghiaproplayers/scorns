import { getTranslations } from 'next-intl/server';
import { CostingReport } from '@/components/admin/costing-report';
import { requireRole } from '@/services/server-session';

export default async function CostingPage() {
  await requireRole(['ADMIN']);
  const t = await getTranslations('costing');

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <CostingReport />
    </main>
  );
}
