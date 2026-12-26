'use client';

import { formatVnd } from '@scorns/domain/money';
import type { AdminProduct } from '@scorns/shared/catalog';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { ProductForm } from '@/components/admin/product-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { ApiError, fetchAdminProductPage, PRODUCTS_PER_PAGE } from '@/services/admin-catalog';

/** The admin's list of products. The form opens over it as a dialog, so the page never reloads. */
export function ProductAdmin() {
  const t = useTranslations('adminProducts');
  const common = useTranslations('admin');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  // `null` = closed, 'new' = empty form, a product = editing it.
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [page, setPage] = useState(1);
  const products = useQuery({
    queryKey: ['admin', 'products', 'page', page],
    queryFn: () => fetchAdminProductPage(page),
    placeholderData: keepPreviousData,
  });
  const pageCount = Math.max(1, Math.ceil((products.data?.total ?? 0) / PRODUCTS_PER_PAGE));

  const status = products.error instanceof ApiError ? products.error.status : null;
  useEffect(() => {
    if (status === 401) router.replace('/login');
  }, [status, router]);

  if (products.isPending || status === 401) {
    return <LoadingBlock label={t('loading')} />;
  }
  if (status === 403) return <p className="text-destructive">{t('adminOnly')}</p>;
  if (products.isError) return <p className="text-destructive">{common('error')}</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-3">
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden="true" />
          {t('add')}
        </Button>
      </div>

      {products.data.total === 0 && <p className="text-muted-foreground">{t('empty')}</p>}
      <ul className="flex flex-col gap-3">
        {products.data.items.map((product) => (
          <li
            key={product.id}
            className="flex items-center gap-3 rounded-md border bg-card p-3"
            data-testid="product-row"
          >
            {product.imageUrls[0] ? (
              // biome-ignore lint/performance/noImgElement: admin thumbnails come from Cloudinary as they are
              <img src={product.imageUrls[0]} alt="" className="size-14 rounded-md object-cover" />
            ) : (
              <div className="size-14 rounded-md bg-muted" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{product.name[locale]}</p>
              <p className="text-muted-foreground text-sm">
                {formatVnd(product.priceVnd)} · {product.categorySlug}
              </p>
            </div>
            {!product.isActive && <Badge variant="secondary">{t('hidden')}</Badge>}
            <Button variant="outline" size="sm" onClick={() => setEditing(product)}>
              <Pencil aria-hidden="true" />
              {t('edit')}
            </Button>
          </li>
        ))}
      </ul>
      <Pager page={page} pageCount={pageCount} setPage={setPage} />

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
