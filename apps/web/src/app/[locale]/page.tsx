import { healthSchema } from '@scorns/shared/health';
import { getTranslations } from 'next-intl/server';

// The API status must be read on every request, never at build time.
export const dynamic = 'force-dynamic';

async function isApiHealthy(): Promise<boolean> {
  const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';
  try {
    const response = await fetch(`${apiOrigin}/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return response.ok && healthSchema.safeParse(await response.json()).success;
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const [home, health, healthy] = await Promise.all([
    getTranslations('home'),
    getTranslations('health'),
    isApiHealthy(),
  ]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-5xl">{home('title')}</h1>
      <p className="text-mocha">{home('tagline')}</p>
      <p
        data-testid="api-status"
        className={`rounded-md border border-latte bg-parchment px-4 py-2 ${healthy ? 'text-sage' : 'text-brick'}`}
      >
        {health(healthy ? 'ok' : 'unreachable')}
      </p>
    </main>
  );
}
