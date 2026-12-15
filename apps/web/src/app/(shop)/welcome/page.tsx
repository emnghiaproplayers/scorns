import { getTranslations } from 'next-intl/server';
import { ProfileForm } from '@/components/auth/profile-form';

export default async function WelcomePage() {
  const t = await getTranslations('profile');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-4xl">{t('welcomeTitle')}</h1>
        <p className="mt-2 text-muted-foreground">{t('welcomeLead')}</p>
      </div>
      <ProfileForm variant="welcome" />
    </main>
  );
}
