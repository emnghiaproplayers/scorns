import { getTranslations } from 'next-intl/server';
import { StaffHome } from '@/components/auth/staff-home';
import { applyAdminLocale } from '@/lib/admin-locale';

export default async function AdminPage() {
  await applyAdminLocale();
  const t = await getTranslations('admin');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl">{t('title')}</h1>
      <StaffHome />
    </main>
  );
}
