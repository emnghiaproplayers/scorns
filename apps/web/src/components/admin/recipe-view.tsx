'use client';

import type { Recipe } from '@scorns/shared/recipes';
import { useLocale, useTranslations } from 'next-intl';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/** What a baker sees: amounts, no money. */
export function RecipeView({ recipe }: { recipe: Recipe }) {
  const t = useTranslations('recipes');
  const units = useTranslations('ingredients.units');
  const locale = useLocale() as 'vi' | 'en';
  const written = recipe.recipe;
  if (!written) return <p className="text-muted-foreground">{t('notYet')}</p>;

  return (
    <>
      <p className="text-lg">{t('makes', { count: written.yieldQty })}</p>
      <Table>
        <TableHead>
          <tr>
            <TableHeader>{t('head.ingredient')}</TableHeader>
            <TableHeader>{t('head.quantity')}</TableHeader>
            <TableHeader>{t('head.waste')}</TableHeader>
          </tr>
        </TableHead>
        <tbody>
          {written.items.map((item) => (
            <TableRow key={item.ingredientId} data-testid="recipe-line">
              <TableCell>{item.name[locale]}</TableCell>
              <TableCell className="whitespace-nowrap font-semibold text-lg">
                {item.quantity.toLocaleString(locale)} {units(item.unit)}
              </TableCell>
              <TableCell>{item.wastePercent ? `${item.wastePercent}%` : '—'}</TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
    </>
  );
}
