import { ALLERGENS } from '@scorns/shared/catalog';
import { Check, ListFilter, SearchX, X } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/motion/reveal';
import { ProductCard } from '@/components/shop/product-card';
import { Pagination } from '@/components/ui/pagination';
import { fetchCategories, fetchProducts } from '@/services/catalog';
import { menuHref, parseExcluded } from '@/utils/allergens';
import { getCurrentLocale } from '@/utils/request-locale';

const PAGE_SIZE = 9;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.menu');
  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: { canonical: '/menu' },
  };
}

const categoryLink = (active: boolean) =>
  `flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 text-sm font-semibold whitespace-nowrap ${
    active ? 'bg-primary text-primary-foreground shadow-soft' : 'hover:bg-muted/60'
  }`;

const chip = (active: boolean) =>
  `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm ${
    active ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-accent'
  }`;

/**
 * Filters and page numbers are plain links, so the page works without scripts, every view has its own
 * address that can be shared, and picking one is an in-app navigation: no full reload.
 */
export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; exclude?: string; page?: string }>;
}) {
  const query = await searchParams;
  const t = await getTranslations('shop');
  const common = await getTranslations('common');
  const locale = await getCurrentLocale();
  const categories = await fetchCategories();
  const category = categories.find((item) => item.slug === query.category)?.slug;
  const exclude = parseExcluded(query.exclude);
  // All categories are read at once, so each one in the sidebar can say how many it holds.
  const matching = await fetchProducts({ exclude });
  const products = category ? matching.filter((item) => item.categorySlug === category) : matching;

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const shown = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-4xl">{t('menu.title')}</h1>
        <p className="text-muted-foreground">{t('menu.lead')}</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label={t('menu.filters')}
          className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-4 shadow-soft lg:sticky lg:top-20"
        >
          <p className="flex items-center gap-2 font-heading text-xl">
            <ListFilter className="size-5 text-ring" aria-hidden="true" />
            {t('menu.filters')}
          </p>
          <div className="flex flex-col gap-2">
            <p className="text-muted-foreground text-xs uppercase tracking-widest">
              {t('menu.category')}
            </p>
            {/* A row that scrolls on a phone, a column beside the products on a wide screen. */}
            <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {[
                { slug: undefined, label: t('menu.all'), count: matching.length },
                ...categories.map((item) => ({
                  slug: item.slug,
                  label: item.name[locale],
                  count: matching.filter((product) => product.categorySlug === item.slug).length,
                })),
              ].map((item) => (
                <li key={item.slug ?? 'all'}>
                  <Link
                    href={menuHref({ category: item.slug, exclude })}
                    scroll={false}
                    className={categoryLink(category === item.slug)}
                    aria-current={category === item.slug ? 'true' : undefined}
                  >
                    {item.label}
                    <span aria-hidden="true" className="text-xs tabular-nums opacity-70">
                      {item.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 border-t border-dashed pt-4">
            <p className="text-muted-foreground text-xs uppercase tracking-widest">
              {t('menu.freeFrom')}
            </p>
            <ul className="flex flex-wrap gap-2">
              {ALLERGENS.map((allergen) => {
                const active = exclude.includes(allergen);
                const next = active
                  ? exclude.filter((item) => item !== allergen)
                  : [...exclude, allergen];
                return (
                  <li key={allergen}>
                    <Link
                      href={menuHref({ category, exclude: next })}
                      scroll={false}
                      className={chip(active)}
                      aria-current={active ? 'true' : undefined}
                    >
                      {active && <Check className="size-3.5" aria-hidden="true" />}
                      {t(`allergen.${allergen}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          {(category || exclude.length > 0) && (
            <Link
              href="/menu"
              scroll={false}
              className="inline-flex items-center gap-1.5 self-start text-sm underline underline-offset-4"
            >
              <X className="size-4" aria-hidden="true" />
              {t('menu.clearFilters')}
            </Link>
          )}
        </nav>

        <div className="flex flex-col gap-5">
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {t('menu.count', { count: products.length })}
          </p>
          {products.length === 0 ? (
            <p className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
              <SearchX className="size-10 text-ring" aria-hidden="true" />
              {t('menu.noResults')}
            </p>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((product, index) => (
                <li key={product.id} className="flex">
                  <Reveal delay={(index % 3) * 0.08} className="flex w-full flex-col">
                    <ProductCard product={product} locale={locale} headingLevel={2} />
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={page}
            pageCount={pageCount}
            hrefFor={(n) => menuHref({ category, exclude, page: n })}
            labels={{
              nav: common('pagination.nav'),
              previous: common('pagination.previous'),
              next: common('pagination.next'),
            }}
          />
        </div>
      </div>
    </main>
  );
}
