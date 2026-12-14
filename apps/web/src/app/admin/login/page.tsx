import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { StaffSignIn } from '@/components/auth/staff-sign-in';

export default async function StaffLoginPage() {
  setRequestLocale(DEFAULT_LOCALE);
  const t = await getTranslations('auth');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl">{t('staffTitle')}</h1>
      <StaffSignIn />
    </main>
  );
}
