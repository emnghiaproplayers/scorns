'use client';

import { doughWeight, scaleRecipe } from '@scorns/domain/costing';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { RECIPES_KEY } from '@/components/admin/recipe-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchRecipe } from '@/services/back-office';

const MAX_PIECES = 10_000;

/** "How much do I weigh for 60?": the recipe multiplied in the browser, with nothing saved. */
export function BatchScaler({ productId }: { productId: string }) {
  const t = useTranslations('scaler');
  const recipes = useTranslations('recipes');
  const units = useTranslations('ingredients.units');
  const locale = useLocale() as 'vi' | 'en';
  // What is typed; empty until then, which means one batch.
  const [typed, setTyped] = useState<string | null>(null);
  const recipe = useQuery({
    queryKey: [...RECIPES_KEY, 'one', productId],
    queryFn: () => fetchRecipe(productId),
    retry: false,
  });

  if (recipe.isError) return <p className="text-destructive">{recipes('problem.other')}</p>;
  if (!recipe.data) return <LoadingBlock label={recipes('loading')} />;

  const name = recipe.data.name[locale];
  const written = recipe.data.recipe;
  const back = (
    <Link
      href={`/admin/recipes/${productId}`}
      className="flex w-fit items-center gap-1 text-muted-foreground text-sm hover:underline print:hidden"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {name}
    </Link>
  );
  if (!written) {
    return (
      <>
        {back}
        <p className="text-muted-foreground">{recipes('notYet')}</p>
      </>
    );
  }

  const value = typed ?? String(written.yieldQty);
  const wanted = Number(value);
  const valid = Number.isInteger(wanted) && wanted >= 1 && wanted <= MAX_PIECES;
  const lines = valid ? scaleRecipe(written, wanted) : [];
  const amount = (quantity: number, unit: 'G' | 'ML' | 'PCS') =>
    `${quantity.toLocaleString(locale)} ${units(unit)}`;
  const factor = (wanted / written.yieldQty).toLocaleString(locale, { maximumFractionDigits: 2 });
  const today = new Date().toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
  });

  return (
    // Paper is white, whatever the screen theme is.
    <div className="flex flex-col gap-4 print:gap-3 print:text-black print:[&_*]:bg-transparent print:[&_*]:text-black print:[&_*]:shadow-none">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl print:text-2xl">
            {name}
            {valid && (
              <span className="hidden print:inline"> · {t('pieces', { count: wanted })}</span>
            )}
          </h1>
          <p className="text-muted-foreground print:hidden">{t('title')}</p>
          {valid && (
            <p className="hidden text-sm print:block">
              {t('factor', { factor, count: written.yieldQty })} {t('printedOn', { date: today })}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          className="print:hidden"
          disabled={!valid}
          onClick={() => window.print()}
        >
          <Printer aria-hidden="true" />
          {t('print')}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-soft print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex w-full flex-col gap-1 font-semibold text-sm sm:w-56">
            <label htmlFor="pieces">{t('wanted')}</label>
            <Input
              id="pieces"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PIECES}
              value={value}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
          {[1, 2, 3].map((batches) => (
            <Button
              key={batches}
              variant={wanted === written.yieldQty * batches ? 'default' : 'outline'}
              onClick={() => setTyped(String(written.yieldQty * batches))}
            >
              {t('batches', { batches, count: written.yieldQty * batches })}
            </Button>
          ))}
        </div>
        <p aria-live="polite" className={valid ? 'text-muted-foreground' : 'text-destructive'}>
          {valid
            ? t('factor', { factor, count: written.yieldQty })
            : t('invalid', { max: MAX_PIECES })}
        </p>
      </div>

      {valid && (
        <>
          <Table className="print:text-base">
            <TableHead>
              <tr>
                <TableHeader>{recipes('head.ingredient')}</TableHeader>
                <TableHeader className="print:hidden">
                  {t('oneBatch', { count: written.yieldQty })}
                </TableHeader>
                <TableHeader>{t('weigh', { count: wanted })}</TableHeader>
                <TableHeader className="hidden print:table-cell">{t('done')}</TableHeader>
              </tr>
            </TableHead>
            <tbody>
              {lines.map((item) => (
                <TableRow key={item.ingredientId} data-testid="scale-line">
                  <TableCell className="font-semibold">{item.name[locale]}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground print:hidden">
                    {amount(item.quantity, item.unit)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-lg">
                    {amount(item.scaled, item.unit)}
                  </TableCell>
                  <TableCell className="hidden print:table-cell">
                    <span className="block size-4 border border-black" />
                  </TableCell>
                </TableRow>
              ))}
            </tbody>
          </Table>
          <p>
            <strong>{t('total', { grams: doughWeight(lines).toLocaleString(locale) })}</strong>{' '}
            <span className="text-muted-foreground text-sm">{t('totalNote')}</span>
          </p>
        </>
      )}
    </div>
  );
}
