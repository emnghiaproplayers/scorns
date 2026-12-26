import { Clock, Map as MapIcon, MapPin, PackageSearch, Quote } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion/reveal';
import { PhotoCredit, SitePhoto } from '@/components/shop/site-photo';
import { Button } from '@/components/ui/button';
import { fetchStore } from '@/services/store';
import { shopInfo } from '@/utils/shop-info';
import { sitePhotos } from '@/utils/site-photos';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.contact');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/contact' },
  };
}

const card = 'flex items-start gap-4 rounded-2xl border bg-card p-5 shadow-soft';
const badge = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-muted';

export default async function ContactPage() {
  const t = await getTranslations('shop.contact');
  const { openingHours } = await fetchStore();
  const localBusiness = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: shopInfo.name,
    url: shopInfo.url,
    address: shopInfo.address,
    openingHours: `Mo-Su ${openingHours.open}-${openingHours.close}`,
  };
  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-10">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: structured data for search engines
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
      />
      <div className="flex flex-col gap-2">
        <h1 className="text-5xl">{t('title')}</h1>
        <p className="text-lg text-muted-foreground">{t('lead')}</p>
      </div>

      <section className="grid items-start gap-8 lg:grid-cols-[2fr_3fr]">
        <div className="flex flex-col gap-4">
          <dl className="flex flex-col gap-4">
            <div className={card}>
              <span className={badge}>
                <MapPin className="size-5 text-ring" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-muted-foreground text-sm">{t('address')}</dt>
                <dd className="font-semibold text-lg">{shopInfo.address}</dd>
              </div>
            </div>
            <div className={card}>
              <span className={badge}>
                <Clock className="size-5 text-ring" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-muted-foreground text-sm">{t('hours')}</dt>
                <dd className="font-semibold text-lg">{t('hoursValue', openingHours)}</dd>
              </div>
            </div>
          </dl>
          <div className={card}>
            <span className={badge}>
              <PackageSearch className="size-5 text-ring" aria-hidden="true" />
            </span>
            <div>
              <p className="text-muted-foreground text-sm">{t('trackTitle')}</p>
              <Link
                href="/orders/track"
                className="font-semibold text-lg underline underline-offset-4"
              >
                {t('track')}
              </Link>
            </div>
          </div>
          <Button asChild size="lg">
            <a href={shopInfo.mapUrl} target="_blank" rel="noreferrer">
              <MapIcon aria-hidden="true" />
              {t('map')}
            </a>
          </Button>
          <p className="text-muted-foreground text-sm">{t('sample')}</p>
        </div>
        <div>
          <div className="aspect-4/3 overflow-hidden rounded-3xl border-4 border-card shadow-lift">
            <SitePhoto
              photo={sitePhotos.shopSeats}
              alt={t('seatsAlt')}
              sizes="(min-width: 1024px) 660px, 100vw"
              priority
            />
          </div>
          <PhotoCredit photo={sitePhotos.shopSeats} label={t('photo')} />
        </div>
      </section>

      <Reveal>
        <figure className="grid items-center gap-8 overflow-hidden rounded-3xl border bg-card shadow-soft md:grid-cols-2">
          <div className="aspect-3/2">
            <SitePhoto
              photo={sitePhotos.berryTart}
              alt={t('tartAlt')}
              sizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          <blockquote className="flex flex-col items-center gap-4 p-8 text-center font-heading text-3xl">
            <Quote className="size-9 text-ring" aria-hidden="true" />
            {t('quote')}
          </blockquote>
        </figure>
      </Reveal>
    </main>
  );
}
