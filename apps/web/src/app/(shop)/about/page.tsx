import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.about');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/about' },
  };
}

export default async function AboutPage() {
  const t = await getTranslations('shop.about');
  return (
    <main id="content" className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10">
      <h1 className="text-4xl">{t('title')}</h1>
      <p className="text-lg">{t('lead')}</p>
      <p>{t('p1')}</p>
      <p className="text-muted-foreground text-sm">{t('p2')}</p>
    </main>
  );
}
