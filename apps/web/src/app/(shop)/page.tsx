import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { DevLinks } from '@/components/dev/dev-links';
import { Faq } from '@/components/home/faq';
import { Hero } from '@/components/home/hero';
import { Reviews } from '@/components/home/reviews';
import { SectionHeading } from '@/components/home/section-heading';
import { Story } from '@/components/home/story';
import { Reveal } from '@/components/motion/reveal';
import { ProductCard } from '@/components/shop/product-card';
import { SitePhoto } from '@/components/shop/site-photo';
import { Button } from '@/components/ui/button';
import { fetchOvenPreview, fetchProducts } from '@/services/catalog';
import { isDemoMode } from '@/utils/demo-mode';
import { getCurrentLocale } from '@/utils/request-locale';
import { sitePhotos } from '@/utils/site-photos';

// DEMO_MODE decides whether the preview links show, so it is read per request.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.home');
  return {
    title: { absolute: 'Scorns' },
    description: t('heroLead'),
    alternates: { canonical: '/' },
  };
}

export default async function HomePage() {
  const t = await getTranslations('shop.home');
  const home = await getTranslations('home');
  const locale = await getCurrentLocale();
  // A handful of products stand in for "best sellers" until orders exist to rank them.
  const featured = (await fetchProducts({})).slice(0, 6);
  // The home page still works when the board cannot be read.
  const coming = ((await fetchOvenPreview())?.batches ?? [])
    .filter((batch) => batch.available > 0 && batch.status !== 'SOLD_OUT')
    .slice(0, 3);

  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-24 px-4 py-10">
      <Hero coming={coming} locale={locale} />

      <section aria-labelledby="featured" className="flex flex-col items-center gap-8">
        <SectionHeading id="featured" title={t('featured')} lead={t('featuredLead')} />
        <ul className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((product, index) => (
            <li key={product.id} className="flex">
              <Reveal delay={(index % 3) * 0.12} className="flex w-full flex-col">
                <ProductCard product={product} locale={locale} />
              </Reveal>
            </li>
          ))}
        </ul>
        <Button asChild variant="outline">
          <Link href="/menu">{t('viewAll')}</Link>
        </Button>
      </section>

      <Story />
      <Reviews />
      <Faq />

      <Reveal>
        <section
          aria-labelledby="closing"
          className="relative flex min-h-72 items-center justify-center overflow-hidden rounded-3xl shadow-lift"
        >
          <SitePhoto
            photo={sitePhotos.ryeBreads}
            alt=""
            sizes="(min-width: 1152px) 1120px, 100vw"
            className="absolute inset-0"
          />
          <div className="absolute inset-0 bg-espresso/65" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-3 p-8 text-center text-cream">
            <h2 id="closing" className="text-3xl sm:text-4xl">
              {t('closing.title')}
            </h2>
            <p className="max-w-md">{t('closing.text')}</p>
            <Button asChild size="lg" variant="secondary">
              <Link href="/oven">{t('seeOven')}</Link>
            </Button>
          </div>
        </section>
      </Reveal>

      {isDemoMode() && <DevLinks title={home('devLinks')} />}
    </main>
  );
}
