import { getTranslations } from 'next-intl/server';
import { Dashboard } from '@/components/admin/dashboard';
import { StaffHome } from '@/components/auth/staff-home';
import { requireStaff } from '@/services/server-session';

export default async function AdminPage() {
  const user = await requireStaff();
  const t = await getTranslations('admin');
  const isAdmin = user.role === 'ADMIN';

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{isAdmin ? t('home') : t('title')}</h1>
      {isAdmin ? <Dashboard /> : <StaffHome />}
    </main>
  );
}
