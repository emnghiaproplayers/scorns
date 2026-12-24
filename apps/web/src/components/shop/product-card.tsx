import { formatVnd } from '@scorns/domain/money';
import type { Product } from '@scorns/shared/catalog';
import type { Locale } from '@scorns/shared/locales';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ProductPhoto } from '@/components/shop/product-photo';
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
      className="flex flex-col gap-3 rounded-lg border bg-card p-3"
      data-testid="product-card"
    >
      <Link href={`/menu/${product.slug}`} className="block" tabIndex={-1} aria-hidden="true">
        <ProductPhoto
          url={product.imageUrls[0]}
          alt=""
          width={480}
          missing={t('product.photoMissing')}
        />
      </Link>
      <div className="flex flex-1 flex-col gap-1">
        <Heading className="text-xl">
          <Link href={`/menu/${product.slug}`} className="underline-offset-4 hover:underline">
            {name}
          </Link>
        </Heading>
        <p className="text-muted-foreground text-sm">
          {allergens ? `${t('menu.contains')}: ${allergens}` : t('menu.containsNothing')}
        </p>
        <p className="mt-auto font-medium">{formatVnd(product.priceVnd)}</p>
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
