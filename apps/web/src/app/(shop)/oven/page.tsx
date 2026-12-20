import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { OvenBoard } from '@/components/shop/oven-board';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('oven');
  return { title: t('title'), description: t('lead'), alternates: { canonical: '/oven' } };
}

export default async function OvenPage() {
  const t = await getTranslations('oven');
  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-4xl">{t('title')}</h1>
        <p className="text-muted-foreground">{t('lead')}</p>
      </div>
      <OvenBoard apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'} />
    </main>
  );
}
