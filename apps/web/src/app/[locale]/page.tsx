import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AccountLink } from '@/components/account-link';
import { ApiStatus } from '@/components/api-status';

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  setRequestLocale((await params).locale);
  const home = await getTranslations('home');

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-5xl">{home('title')}</h1>
      <p className="text-muted-foreground">{home('tagline')}</p>
      <ApiStatus />
      <AccountLink />
    </main>
  );
}
