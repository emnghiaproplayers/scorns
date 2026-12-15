import { getTranslations } from 'next-intl/server';
import { AccountLink } from '@/components/account-link';
import { ApiStatus } from '@/components/api-status';
import { DevLinks } from '@/components/dev-links';
import { isDemoMode } from '@/lib/demo-mode';

// DEMO_MODE decides whether the preview links show, so it is read per request.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const home = await getTranslations('home');

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-5xl">{home('title')}</h1>
      <p className="text-muted-foreground">{home('tagline')}</p>
      <ApiStatus />
      <AccountLink />
      {isDemoMode() && <DevLinks title={home('devLinks')} />}
    </main>
  );
}
