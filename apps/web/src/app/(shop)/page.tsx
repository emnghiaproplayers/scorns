import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { DevLinks } from '@/components/dev/dev-links';
import { ProductCard } from '@/components/shop/product-card';
import { Button } from '@/components/ui/button';
import { fetchProducts } from '@/services/catalog';
import { isDemoMode } from '@/utils/demo-mode';
import { getCurrentLocale } from '@/utils/request-locale';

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
  const featured = (await fetchProducts({})).slice(0, 3);

  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-10">
      <section className="flex flex-col items-start gap-4 rounded-lg border bg-card p-8 sm:p-12">
        <p className="text-muted-foreground text-sm uppercase tracking-widest">{t('eyebrow')}</p>
        <h1 className="text-5xl">{t('heroTitle')}</h1>
        <p className="max-w-xl text-lg">{t('heroLead')}</p>
        <Button asChild size="lg">
          <Link href="/menu">{t('browse')}</Link>
        </Button>
      </section>

      <section aria-labelledby="coming-out" className="rounded-lg border border-dashed p-6">
        <h2 id="coming-out" className="text-2xl">
          {t('ovenSoon')}
        </h2>
        <p className="text-muted-foreground">{t('ovenSoonLead')}</p>
      </section>

      <section aria-labelledby="featured" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="featured" className="text-3xl">
              {t('featured')}
            </h2>
            <p className="text-muted-foreground">{t('featuredLead')}</p>
          </div>
          <Link href="/menu" className="underline underline-offset-4">
            {t('viewAll')}
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3">
          {featured.map((product) => (
            <li key={product.id} className="flex">
              <div className="flex w-full flex-col">
                <ProductCard product={product} locale={locale} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isDemoMode() && <DevLinks title={home('devLinks')} />}
    </main>
  );
}
