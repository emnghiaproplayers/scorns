import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.policies');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/policies' },
  };
}

export default async function PoliciesPage() {
  const t = await getTranslations('shop.policies');
  const sections = ['refund', 'hold', 'allergen'] as const;
  return (
    <main id="content" className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="text-4xl">{t('title')}</h1>
      {sections.map((key) => (
        <section key={key} className="flex flex-col gap-1">
          <h2 className="text-2xl">{t(`${key}Title`)}</h2>
          <p>{t(key)}</p>
        </section>
      ))}
      <p className="text-muted-foreground text-sm">{t('sample')}</p>
    </main>
  );
}
