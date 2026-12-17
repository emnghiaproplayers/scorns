import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { HoldButton } from '@/components/shop/hold-button';
import { ProductPhoto } from '@/components/shop/product-photo';
import { Badge } from '@/components/ui/badge';
import { fetchProduct } from '@/services/catalog';
import { photoUrl } from '@/utils/image';
import { getCurrentLocale } from '@/utils/request-locale';
import { siteUrl } from '@/utils/site-url';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await fetchProduct((await params).slug);
  if (!product) return {};
  const locale = await getCurrentLocale();
  const image = product.imageUrls[0];
  return {
    title: product.name[locale],
    description: product.description[locale],
    alternates: { canonical: `/menu/${product.slug}` },
    openGraph: {
      title: product.name[locale],
      description: product.description[locale],
      type: 'website',
      images: image ? [{ url: photoUrl(image, 1200) }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await fetchProduct(slug);
  if (!product) notFound();
  const t = await getTranslations('shop');
  const locale = await getCurrentLocale();
  const [main, ...others] = product.imageUrls;

  // Lets search engines show the price and photo in results.
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name[locale],
    description: product.description[locale],
    image: product.imageUrls,
    url: `${siteUrl}/menu/${product.slug}`,
    offers: { '@type': 'Offer', price: product.priceVnd, priceCurrency: 'VND' },
  };

  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <script
        type="application/ld+json"
        // The data is ours and JSON.stringify escapes it; `<` is replaced so it cannot close the tag.
        // biome-ignore lint/security/noDangerouslySetInnerHtml: structured data for search engines
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Link href="/menu" className="text-muted-foreground underline underline-offset-4">
        {t('product.back')}
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <ProductPhoto
            url={main}
            alt={product.name[locale]}
            width={800}
            missing={t('product.photoMissing')}
            priority
          />
          {others.length > 0 && (
            <ul className="grid grid-cols-4 gap-2">
              {others.map((url) => (
                <li key={url}>
                  <ProductPhoto url={url} alt="" width={200} missing="" />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl">{product.name[locale]}</h1>
          <p className="text-2xl">{formatVnd(product.priceVnd)}</p>
          <p>{product.description[locale]}</p>
          {product.shelfLifeHours && (
            <p className="text-muted-foreground text-sm">
              {t('product.shelfLife', { hours: product.shelfLifeHours })}
            </p>
          )}

          <section aria-labelledby="batches" className="flex flex-col gap-2">
            <h2 id="batches" className="text-xl">
              {t('product.batchesTitle')}
            </h2>
            <p className="text-muted-foreground text-sm">
              {product.reservable ? t('product.holdable') : t('product.walkIn')}
            </p>
            {product.batches.length === 0 ? (
              <p className="text-muted-foreground">{t('product.noBatches')}</p>
            ) : (
              <ul className="flex flex-col gap-1" data-testid="batch-list">
                {product.batches.map((batch) => {
                  const time = formatVnTime(new Date(batch.scheduledOutAt));
                  return (
                    <li key={batch.id}>
                      {batch.available > 0
                        ? t('product.batchLine', { time, count: batch.available })
                        : t('product.batchSoldOut', { time })}{' '}
                      <span className="text-muted-foreground text-sm">
                        ({t(`product.batchStatus.${batch.status}`)})
                      </span>{' '}
                      <HoldButton
                        bakeBatchId={batch.id}
                        productSlug={product.slug}
                        productName={product.name}
                        unitPriceVnd={product.priceVnd}
                        scheduledOutAt={batch.scheduledOutAt}
                        available={batch.available}
                        opensAt={batch.publicReserveFrom}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="allergens" className="flex flex-col gap-2">
            <h2 id="allergens" className="text-xl">
              {t('product.allergens')}
            </h2>
            {product.allergens.length === 0 ? (
              <p className="text-muted-foreground">{t('menu.containsNothing')}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {product.allergens.map((allergen) => (
                  <li key={allergen}>
                    <Badge variant="secondary">{t(`allergen.${allergen}`)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="storage" className="flex flex-col gap-2">
            <h2 id="storage" className="text-xl">
              {t('product.storage')}
            </h2>
            <p>{product.storageNotes[locale]}</p>
          </section>

          {product.reheat.length > 0 && (
            <section aria-labelledby="reheat" className="flex flex-col gap-3">
              <h2 id="reheat" className="text-xl">
                {t('product.reheat')}
              </h2>
              {product.reheat.map((guide) => (
                <div key={guide.device} className="rounded-md border bg-card p-3">
                  <h3 className="font-medium">
                    {t(`product.device.${guide.device}`)} ·{' '}
                    {t('product.temperature', { value: guide.temperatureC })} ·{' '}
                    {t('product.minutes', { value: Math.round(guide.durationSec / 60) })}
                  </h3>
                  <ol className="mt-2 list-decimal pl-5">
                    {guide.steps.map((step) => (
                      <li key={step.vi}>{step[locale]}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
