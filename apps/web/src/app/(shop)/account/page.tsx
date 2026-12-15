import { getTranslations } from 'next-intl/server';
import { ProfileForm } from '@/components/auth/profile-form';

export default async function AccountPage() {
  const t = await getTranslations('profile');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-center text-4xl">{t('accountTitle')}</h1>
      <ProfileForm variant="account" />
    </main>
  );
}
