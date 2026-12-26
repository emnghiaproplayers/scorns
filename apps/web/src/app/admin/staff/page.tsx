import { getTranslations } from 'next-intl/server';
import { StaffAdmin } from '@/components/admin/staff-admin';
import { requireAdmin } from '@/services/server-session';

export default async function AdminStaffPage() {
  const user = await requireAdmin();
  const t = await getTranslations('staff');

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <StaffAdmin myId={user.id} />
    </main>
  );
}
