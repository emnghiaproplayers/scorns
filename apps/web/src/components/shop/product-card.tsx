import { formatVnd } from '@scorns/domain/money';
import type { Product } from '@scorns/shared/catalog';
import type { Locale } from '@scorns/shared/locales';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ProductPhoto } from '@/components/shop/product-photo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export async function ProductCard({
  product,
  locale,
  headingLevel = 3,
}: {
  product: Product;
  locale: Locale;
  /** Cards sit under an h2 on the home page and straight under the h1 on the menu. */
  headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;
  const t = await getTranslations('shop');
  const name = product.name[locale];
  const allergens = product.allergens.map((allergen) => t(`allergen.${allergen}`)).join(', ');

  return (
    <article
      className="group flex flex-1 flex-col gap-3 rounded-2xl border bg-card p-3 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0"
      data-testid="product-card"
    >
      <Link
        href={`/menu/${product.slug}`}
        className="relative block overflow-hidden rounded-xl"
        tabIndex={-1}
        aria-hidden="true"
      >
        <div className="transition-transform duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100">
          <ProductPhoto
            url={product.imageUrls[0]}
            alt=""
            width={480}
            missing={t('product.photoMissing')}
          />
        </div>
        <span className="absolute right-2 bottom-2 rounded-full bg-card px-3 py-1 font-semibold text-sm tabular-nums shadow-soft">
          {formatVnd(product.priceVnd)}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2">
        <Heading className="text-xl">
          <Link href={`/menu/${product.slug}`} className="underline-offset-4 hover:underline">
            {name}
          </Link>
        </Heading>
        {/* The price on the photo is hidden from screen readers along with the photo. */}
        <p className="sr-only">{formatVnd(product.priceVnd)}</p>
        <p className="mt-auto flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
          {allergens ? (
            <>
              <span className="sr-only">{`${t('menu.contains')}: ${allergens}`}</span>
              <span aria-hidden="true">{t('menu.contains')}:</span>
              {product.allergens.map((allergen) => (
                <Badge key={allergen} variant="outline" aria-hidden="true">
                  {t(`allergen.${allergen}`)}
                </Badge>
              ))}
            </>
          ) : (
            <Badge variant="soft">{t('menu.containsNothing')}</Badge>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href={`/menu/${product.slug}`}>
            <Eye aria-hidden="true" />
            {t('menu.details')}
          </Link>
        </Button>
        <Button size="sm" className="flex-1" disabled title={t('menu.addSoon')}>
          <Plus aria-hidden="true" />
          {t('menu.add')}
        </Button>
      </div>
    </article>
  );
}
