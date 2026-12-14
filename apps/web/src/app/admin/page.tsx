import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { StaffHome } from '@/components/auth/staff-home';

export default async function AdminPage() {
  setRequestLocale(DEFAULT_LOCALE);
  const t = await getTranslations('admin');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl">{t('title')}</h1>
      <StaffHome />
    </main>
  );
}
