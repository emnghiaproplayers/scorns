import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TrackOrder } from '@/components/shop/track-order';
import { isDemoMode } from '@/utils/demo-mode';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('track');
  return { title: t('title'), robots: { index: false } };
}

export default async function TrackOrderPage() {
  const t = await getTranslations('track');
  return (
    <main id="content" className="mx-auto flex max-w-md flex-col gap-6 px-4 py-8">
      <h1 className="text-4xl">{t('title')}</h1>
      <TrackOrder phoneEnabled={isDemoMode()} />
    </main>
  );
}
