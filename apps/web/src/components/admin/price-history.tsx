'use client';

import { formatUnitCost, unitCost } from '@scorns/domain/costing';
import { formatVnd } from '@scorns/domain/money';
import { type Ingredient, PRICES_PER_PAGE, type PriceInput } from '@scorns/shared/ingredients';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchPrices } from '@/services/back-office';

/** `YYYY-MM-DD` as a short date; read as UTC so the day never shifts. */
export function useDay() {
  const format = useFormatter();
  return (day: string) =>
    format.dateTime(new Date(day), {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      timeZone: 'UTC',
    });
}

export function Change({ percent }: { percent: number | null }) {
  const t = useTranslations('ingredients');
  if (!percent) return <span className="text-muted-foreground">—</span>;
  const up = percent > 0;
  return (
    <span className={up ? 'font-semibold text-destructive' : 'font-semibold text-success'}>
      <span aria-hidden="true">{up ? '▲' : '▼'} </span>
      <span className="sr-only">{t(up ? 'up' : 'down')} </span>
      {Math.abs(percent)}%
    </span>
  );
}

/** The unit price over time. The table below says the same in numbers. */
function Trend({ points }: { points: PriceInput[] }) {
  const t = useTranslations('ingredients');
  const day = useDay();
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return null;
  const costs = points.map(unitCost);
  const low = Math.min(...costs);
  const span = Math.max(...costs) - low;
  const at = costs.map((cost, index) => ({
    x: 10 + (index * 540) / (points.length - 1),
    y: span ? 90 - ((cost - low) / span) * 80 : 50,
  }));

  return (
    <figure className="flex flex-col gap-1">
      <svg
        viewBox="0 0 560 100"
        role="img"
        aria-label={t('trend', { from: formatUnitCost(first), to: formatUnitCost(last) })}
        className="h-24 w-full text-primary"
      >
        <polyline
          points={at.map(({ x, y }) => `${x},${y}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
        {at.map(({ x, y }) => (
          <circle key={x} cx={x} cy={y} r="5" fill="currentColor" />
        ))}
      </svg>
      <figcaption className="flex justify-between text-muted-foreground text-xs">
        <span>{day(first.effectiveFrom)}</span>
        <span>{day(last.effectiveFrom)}</span>
      </figcaption>
    </figure>
  );
}

export function PriceHistoryList({ ingredient }: { ingredient: Ingredient }) {
  const t = useTranslations('ingredients');
  const units = useTranslations('ingredients.units');
  const locale = useLocale() as 'vi' | 'en';
  const day = useDay();
  const [page, setPage] = useState(1);
  const history = useQuery({
    queryKey: ['admin', 'ingredients', 'prices', ingredient.id, page],
    queryFn: () => fetchPrices(ingredient.id, page),
    placeholderData: keepPreviousData,
    retry: false,
  });

  if (history.isPending) return <LoadingBlock label={t('loading')} />;
  if (history.isError) return <p className="text-destructive">{t('problem.other')}</p>;
  const { items, total, trend } = history.data;

  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold">{ingredient.name[locale]}</p>
      <Trend points={trend} />
      <Table>
        <TableHead>
          <tr>
            <TableHeader>{t('head.from')}</TableHeader>
            <TableHeader>{t('head.pack')}</TableHeader>
            <TableHeader>{t('head.unitPrice')}</TableHeader>
            <TableHeader>{t('head.change')}</TableHeader>
            <TableHeader>{t('head.by')}</TableHeader>
          </tr>
        </TableHead>
        <tbody>
          {items.map((price) => (
            <TableRow key={price.id} data-testid="price-row">
              <TableCell>{day(price.effectiveFrom)}</TableCell>
              <TableCell className="whitespace-nowrap">
                {formatVnd(price.packPriceVnd)} / {price.packSize.toLocaleString(locale)}{' '}
                {units(ingredient.unit)}
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatUnitCost(price)}</TableCell>
              <TableCell className="whitespace-nowrap">
                <Change percent={price.changePercent} />
              </TableCell>
              <TableCell>{price.by ?? t('sample')}</TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <Pager page={page} pageCount={Math.ceil(total / PRICES_PER_PAGE)} setPage={setPage} />
    </div>
  );
}
