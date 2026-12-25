import { getTranslations } from 'next-intl/server';
import { StaffHome } from '@/components/auth/staff-home';
import { requireStaff } from '@/services/server-session';

export default async function AdminPage() {
  await requireStaff();
  const t = await getTranslations('admin');

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <StaffHome />
    </main>
  );
}
