import { ALLERGENS } from '@scorns/shared/catalog';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ProductCard } from '@/components/shop/product-card';
import { fetchCategories, fetchProducts } from '@/services/catalog';
import { menuHref, parseExcluded } from '@/utils/allergens';
import { getCurrentLocale } from '@/utils/request-locale';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.menu');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/menu' },
  };
}

const chip = (active: boolean) =>
  `inline-flex h-9 items-center rounded-full border px-4 text-sm ${
    active ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-accent'
  }`;

/**
 * Filters are plain links, so the page works without scripts, every filter has its own address that can
 * be shared, and picking one is an in-app navigation: no full reload.
 */
export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; exclude?: string }>;
}) {
  const query = await searchParams;
  const t = await getTranslations('shop');
  const locale = await getCurrentLocale();
  const categories = await fetchCategories();
  const category = categories.find((item) => item.slug === query.category)?.slug;
  const exclude = parseExcluded(query.exclude);
  const products = await fetchProducts({ category, exclude });

  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-4xl">{t('menu.title')}</h1>
        <p className="text-muted-foreground">{t('menu.lead')}</p>
      </div>

      <nav aria-label={t('menu.category')} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-sm">{t('menu.category')}</span>
          <Link
            href={menuHref({ exclude })}
            scroll={false}
            className={chip(!category)}
            aria-current={!category ? 'true' : undefined}
          >
            {t('menu.all')}
          </Link>
          {categories.map((item) => (
            <Link
              key={item.slug}
              href={menuHref({ category: item.slug, exclude })}
              scroll={false}
              className={chip(category === item.slug)}
              aria-current={category === item.slug ? 'true' : undefined}
            >
              {item.name[locale]}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-sm">{t('menu.freeFrom')}</span>
          {ALLERGENS.map((allergen) => {
            const active = exclude.includes(allergen);
            const next = active
              ? exclude.filter((item) => item !== allergen)
              : [...exclude, allergen];
            return (
              <Link
                key={allergen}
                href={menuHref({ category, exclude: next })}
                scroll={false}
                className={chip(active)}
                aria-current={active ? 'true' : undefined}
              >
                {t(`allergen.${allergen}`)}
              </Link>
            );
          })}
          {(category || exclude.length > 0) && (
            <Link href="/menu" scroll={false} className="text-sm underline underline-offset-4">
              {t('menu.clearFilters')}
            </Link>
          )}
        </div>
      </nav>

      <p className="text-muted-foreground text-sm" aria-live="polite">
        {t('menu.count', { count: products.length })}
      </p>
      {products.length === 0 ? (
        <p>{t('menu.noResults')}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.id} className="flex">
              <div className="flex w-full flex-col">
                <ProductCard product={product} locale={locale} headingLevel={2} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
