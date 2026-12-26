import { getTranslations } from 'next-intl/server';
import { SettingsForm } from '@/components/admin/settings-form';
import { requireAdmin } from '@/services/server-session';

export default async function AdminSettingsPage() {
  await requireAdmin();
  const t = await getTranslations('settings');

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('title')}</h1>
      <SettingsForm />
    </main>
  );
}
