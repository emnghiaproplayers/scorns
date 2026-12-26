import { ReceiptText } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ProfileForm } from '@/components/auth/profile-form';

export default async function AccountPage() {
  const t = await getTranslations('profile');
  const orders = await getTranslations('myOrders');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-center text-4xl">{t('accountTitle')}</h1>
      <ProfileForm variant="account" />
      <Link
        href="/account/orders"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border bg-card font-semibold shadow-soft hover:shadow-lift"
      >
        <ReceiptText className="size-4 text-ring" aria-hidden="true" />
        {orders('title')}
      </Link>
    </main>
  );
}
