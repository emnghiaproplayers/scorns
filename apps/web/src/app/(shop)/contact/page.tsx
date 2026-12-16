import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { shopInfo } from '@/utils/shop-info';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.contact');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/contact' },
  };
}

export default async function ContactPage() {
  const t = await getTranslations('shop.contact');
  const localBusiness = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: shopInfo.name,
    url: shopInfo.url,
    address: shopInfo.address,
    openingHours: `Mo-Su ${shopInfo.hours.open}-${shopInfo.hours.close}`,
  };
  return (
    <main id="content" className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: structured data for search engines
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
      />
      <h1 className="text-4xl">{t('title')}</h1>
      <dl className="grid gap-3">
        <div>
          <dt className="text-muted-foreground text-sm">{t('address')}</dt>
          <dd>{shopInfo.address}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">{t('hours')}</dt>
          <dd>{t('hoursValue', shopInfo.hours)}</dd>
        </div>
      </dl>
      <Button asChild variant="outline" className="self-start">
        <a href={shopInfo.mapUrl} target="_blank" rel="noreferrer">
          {t('map')}
        </a>
      </Button>
      <p className="text-muted-foreground text-sm">{t('sample')}</p>
    </main>
  );
}
