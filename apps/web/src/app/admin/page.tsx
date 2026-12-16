import { getTranslations } from 'next-intl/server';
import { StaffHome } from '@/components/auth/staff-home';
import { requireStaff } from '@/services/server-session';

export default async function AdminPage() {
  await requireStaff();
  const t = await getTranslations('admin');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl">{t('title')}</h1>
      <StaffHome />
    </main>
  );
}
