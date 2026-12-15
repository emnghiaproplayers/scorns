import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CustomerSignIn } from '@/components/auth/customer-sign-in';
import { isDemoMode } from '@/lib/demo-mode';

// DEMO_MODE decides whether phone sign-in is offered, so it is read per request.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }> };

export default async function LoginPage({ params }: Props) {
  setRequestLocale((await params).locale);
  const t = await getTranslations('auth');

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl">{t('account')}</h1>
      <CustomerSignIn phoneEnabled={isDemoMode()} />
    </main>
  );
}
