'use client';

import { RECIPES_PER_PAGE } from '@scorns/shared/recipes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchRecipes } from '@/services/back-office';

export const RECIPES_KEY = ['admin', 'recipes'];
const cell = 'max-md:block max-md:py-1';

export function RecipeList({ canEdit }: { canEdit: boolean }) {
  const t = useTranslations('recipes');
  const locale = useLocale() as 'vi' | 'en';
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const list = useQuery({
    queryKey: [...RECIPES_KEY, 'list', page, q.trim(), locale],
    queryFn: () => fetchRecipes({ page, q: q.trim(), locale }),
    placeholderData: keepPreviousData,
    retry: false,
  });

  return (
    <div className="flex flex-col gap-4">
      <input
        className={`${fieldClass} max-w-xs`}
        type="search"
        aria-label={t('search')}
        placeholder={t('search')}
        value={q}
        onChange={(event) => {
          setQ(event.target.value);
          setPage(1);
        }}
      />

      {list.isPending ? (
        <LoadingBlock label={t('loading')} />
      ) : list.isError ? (
        <p className="text-destructive">{t('problem.other')}</p>
      ) : list.data.total === 0 ? (
        <p className="text-muted-foreground">{t('none')}</p>
      ) : (
        <>
          <Table className="max-md:block">
            <TableHead className="max-md:hidden">
              <tr>
                <TableHeader>{t('head.product')}</TableHeader>
                <TableHeader>{t('head.yield')}</TableHeader>
                <TableHeader>{t('head.count')}</TableHeader>
                <TableHeader>{t('head.actions')}</TableHeader>
              </tr>
            </TableHead>
            <tbody className="max-md:block">
              {list.data.items.map((item) => {
                const written = item.yieldQty !== null;
                return (
                  <TableRow
                    key={item.productId}
                    className="max-md:block max-md:py-2"
                    data-testid="recipe-row"
                  >
                    <TableCell className={`${cell} font-semibold`}>{item.name[locale]}</TableCell>
                    <TableCell className={cell}>
                      {written ? (
                        t('pieces', { count: item.yieldQty ?? 0 })
                      ) : (
                        <Badge variant="secondary">{t('missing')}</Badge>
                      )}
                    </TableCell>
                    <TableCell className={`${cell} ${written ? '' : 'max-md:hidden'}`}>
                      {written ? t('lines', { count: item.itemCount }) : '—'}
                    </TableCell>
                    <TableCell className={cell}>
                      {(written || canEdit) && (
                        <Link
                          href={`/admin/recipes/${encodeURIComponent(item.productId)}`}
                          className={buttonVariants({
                            size: 'sm',
                            variant: written ? 'outline' : 'default',
                          })}
                        >
                          {t(written ? 'open' : 'write')}
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </tbody>
          </Table>
          <Pager
            page={page}
            pageCount={Math.ceil(list.data.total / RECIPES_PER_PAGE)}
            setPage={setPage}
          />
        </>
      )}
    </div>
  );
}
