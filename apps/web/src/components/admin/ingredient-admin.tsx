'use client';

import { formatUnitCost } from '@scorns/domain/costing';
import { formatVnd } from '@scorns/domain/money';
import { INGREDIENTS_PER_PAGE, type Ingredient } from '@scorns/shared/ingredients';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { History, Pencil, Plus, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  INGREDIENTS_KEY,
  NewIngredientForm,
  PriceForm,
  RenameForm,
} from '@/components/admin/ingredient-forms';
import { Change, PriceHistoryList, useDay } from '@/components/admin/price-history';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchIngredients } from '@/services/back-office';

type Asking = { ingredient: Ingredient; kind: 'price' | 'history' | 'rename' };
const cell = 'max-md:block max-md:py-1';

export function IngredientAdmin() {
  const t = useTranslations('ingredients');
  const units = useTranslations('ingredients.units');
  const locale = useLocale() as 'vi' | 'en';
  const day = useDay();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState<Asking | null>(null);
  const list = useQuery({
    queryKey: [...INGREDIENTS_KEY, 'list', page, q.trim(), locale],
    queryFn: () => fetchIngredients({ page, q: q.trim(), locale }),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const close = () => setAsking(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
        <Button type="button" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          {t('add')}
        </Button>
      </div>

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
                <TableHeader>{t('head.name')}</TableHeader>
                <TableHeader>{t('head.pack')}</TableHeader>
                <TableHeader>{t('head.unitPrice')}</TableHeader>
                <TableHeader>{t('head.change')}</TableHeader>
                <TableHeader>{t('head.from')}</TableHeader>
                <TableHeader>{t('head.actions')}</TableHeader>
              </tr>
            </TableHead>
            <tbody className="max-md:block">
              {list.data.items.map((item) => (
                <TableRow
                  key={item.id}
                  className="max-md:block max-md:py-2"
                  data-testid="ingredient-row"
                >
                  <TableCell className={cell}>
                    <span className="mr-2 font-semibold">{item.name[locale]}</span>
                    <Badge variant="secondary">{units(item.unit)}</Badge>
                  </TableCell>
                  <TableCell className={cell}>
                    {formatVnd(item.price.packPriceVnd)} /{' '}
                    {item.price.packSize.toLocaleString(locale)} {units(item.unit)}
                  </TableCell>
                  <TableCell className={`${cell} whitespace-nowrap font-semibold`}>
                    {formatUnitCost(item.price)}/{units(item.unit)}
                  </TableCell>
                  <TableCell
                    className={`${cell} whitespace-nowrap ${item.changePercent ? '' : 'max-md:hidden'}`}
                  >
                    <Change percent={item.changePercent} />
                  </TableCell>
                  <TableCell className={cell}>
                    <span className="text-muted-foreground md:hidden">{t('head.from')} </span>
                    {day(item.price.effectiveFrom)}
                  </TableCell>
                  <TableCell className={cell}>
                    <span className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setAsking({ ingredient: item, kind: 'price' })}
                      >
                        <Tag aria-hidden="true" />
                        {t('newPrice')}
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        aria-label={t('history')}
                        title={t('history')}
                        onClick={() => setAsking({ ingredient: item, kind: 'history' })}
                      >
                        <History aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        aria-label={t('rename')}
                        title={t('rename')}
                        onClick={() => setAsking({ ingredient: item, kind: 'rename' })}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </tbody>
          </Table>
          <Pager
            page={page}
            pageCount={Math.ceil(list.data.total / INGREDIENTS_PER_PAGE)}
            setPage={setPage}
          />
        </>
      )}

      {adding && (
        <Modal title={t('add')} closeLabel={t('closeDialog')} onClose={() => setAdding(false)}>
          <NewIngredientForm onDone={() => setAdding(false)} />
        </Modal>
      )}
      {asking && (
        <Modal
          title={t(
            asking.kind === 'price' ? 'newPrice' : asking.kind === 'rename' ? 'rename' : 'history',
          )}
          closeLabel={t('closeDialog')}
          className={asking.kind === 'history' ? 'w-[min(40rem,calc(100vw-2rem))]' : undefined}
          onClose={close}
        >
          {asking.kind === 'price' && <PriceForm ingredient={asking.ingredient} onDone={close} />}
          {asking.kind === 'rename' && <RenameForm ingredient={asking.ingredient} onDone={close} />}
          {asking.kind === 'history' && <PriceHistoryList ingredient={asking.ingredient} />}
        </Modal>
      )}
    </div>
  );
}
