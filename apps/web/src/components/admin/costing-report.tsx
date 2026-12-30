'use client';

import {
  formatUnitCost,
  grossMargin,
  isLowMargin,
  MARGIN_WARNING_PERCENT,
  suggestedPrice,
} from '@scorns/domain/costing';
import { formatVnd } from '@scorns/domain/money';
import { useQuery } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchCosting } from '@/services/back-office';

export const COSTING_KEY = ['admin', 'costing'];
const PER_PAGE = 10;
const cell = 'max-md:block max-md:py-1';
/** A column name shown beside the number once the table head is hidden on a phone. */
const label = 'text-muted-foreground md:hidden';

export function CostingReport() {
  const t = useTranslations('costing');
  const locale = useLocale() as 'vi' | 'en';
  const report = useQuery({ queryKey: COSTING_KEY, queryFn: fetchCosting, retry: false });
  const [picked, setPicked] = useState('');
  const [percent, setPercent] = useState(0);
  const [page, setPage] = useState(1);

  if (report.isPending) return <LoadingBlock label={t('loading')} />;
  if (report.isError) return <p className="text-destructive">{t('failed')}</p>;
  const { items, withoutRecipe } = report.data;
  const ingredients = [...report.data.ingredients].sort((a, b) =>
    a.name[locale].localeCompare(b.name[locale], locale),
  );
  const chosen = ingredients.find((item) => item.id === picked) ?? ingredients[0];
  const changed = percent !== 0;

  // Cut, not rounded: 59.96 must not read as 60 beside a warning.
  const inPercent = (value: number) =>
    `${(Math.floor(value * 10) / 10).toLocaleString(locale, { maximumFractionDigits: 1 })}%`;
  const margin = (value: number) =>
    isLowMargin(value, MARGIN_WARNING_PERCENT) ? (
      <strong className="inline-flex items-center gap-1 text-destructive">
        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
        {inPercent(value)} · {t('low', { threshold: MARGIN_WARNING_PERCENT })}
      </strong>
    ) : (
      <strong>{inPercent(value)}</strong>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        {t('warnBelow', { threshold: MARGIN_WARNING_PERCENT })}
      </p>

      {chosen && (
        <section
          className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-soft"
          aria-labelledby="what-if"
        >
          <h2 id="what-if" className="text-2xl">
            {t('whatIf')}
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex w-full flex-col gap-1 font-semibold text-sm sm:w-72">
              {t('ingredient')}
              <select
                className={fieldClass}
                value={chosen.id}
                onChange={(event) => setPicked(event.target.value)}
              >
                {ingredients.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name[locale]} (
                    {formatUnitCost({ packPriceVnd: item.unitCostVnd, packSize: 1 })}/
                    {t(`unit.${item.unit}`)})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-56 flex-1 flex-col gap-1 font-semibold text-sm">
              {t('change', { percent: percent > 0 ? `+${percent}` : String(percent) })}
              <input
                type="range"
                className="h-11 w-full accent-primary"
                min={-50}
                max={200}
                step={5}
                value={percent}
                onChange={(event) => setPercent(Number(event.target.value))}
              />
            </label>
            <Button variant="outline" disabled={!changed} onClick={() => setPercent(0)}>
              {t('reset')}
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">{t('notSaved')}</p>
        </section>
      )}

      {items.length === 0 ? (
        <p className="text-muted-foreground">{t('none')}</p>
      ) : (
        <>
          <Table className="max-md:block">
            <TableHead className="max-md:hidden">
              <tr>
                <TableHeader>{t('head.product')}</TableHeader>
                <TableHeader>{t('head.cost')}</TableHeader>
                <TableHeader>{t('head.price')}</TableHeader>
                <TableHeader>{t('head.margin')}</TableHeader>
                {changed && <TableHeader>{t('head.after')}</TableHeader>}
                <TableHeader>{t('head.suggested')}</TableHeader>
              </tr>
            </TableHead>
            <tbody className="max-md:block">
              {items.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((item) => {
                const cost =
                  item.unitCostVnd + ((item.shares[chosen?.id ?? ''] ?? 0) * percent) / 100;
                const after = grossMargin(item.priceVnd, cost);
                const low = isLowMargin(after, MARGIN_WARNING_PERCENT);
                return (
                  <TableRow
                    key={item.productId}
                    className="max-md:block max-md:py-2"
                    data-testid="costing-row"
                  >
                    <TableCell className={`${cell} font-semibold`}>{item.name[locale]}</TableCell>
                    <TableCell className={`${cell} tabular-nums`}>
                      <span className={label}>{t('head.cost')}: </span>
                      {formatVnd(Math.round(cost))}
                    </TableCell>
                    <TableCell className={`${cell} tabular-nums`}>
                      <span className={label}>{t('head.price')}: </span>
                      {formatVnd(item.priceVnd)}
                    </TableCell>
                    <TableCell className={`${cell} tabular-nums`}>
                      <span className={label}>{t('head.margin')}: </span>
                      {changed ? (
                        <span className="text-muted-foreground">
                          {inPercent(grossMargin(item.priceVnd, item.unitCostVnd))}
                        </span>
                      ) : (
                        margin(after)
                      )}
                    </TableCell>
                    {changed && (
                      <TableCell className={`${cell} tabular-nums`}>
                        <span className={label}>{t('head.after')}: </span>
                        {margin(after)}
                      </TableCell>
                    )}
                    <TableCell className={`${cell} tabular-nums ${low ? '' : 'max-md:hidden'}`}>
                      <span className={label}>{t('head.suggested')}: </span>
                      {low
                        ? formatVnd(
                            Math.ceil(suggestedPrice(cost, MARGIN_WARNING_PERCENT) / 1000) * 1000,
                          )
                        : '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </tbody>
          </Table>
          <Pager page={page} pageCount={Math.ceil(items.length / PER_PAGE)} setPage={setPage} />
        </>
      )}

      {withoutRecipe > 0 && (
        <p className="text-muted-foreground text-sm">
          {t('withoutRecipe', { count: withoutRecipe })}{' '}
          <Link href="/admin/recipes" className="underline">
            {t('toRecipes')}
          </Link>
        </p>
      )}
    </div>
  );
}
