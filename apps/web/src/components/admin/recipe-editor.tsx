'use client';

import { formatUnitCost } from '@scorns/domain/costing';
import type { Ingredient } from '@scorns/shared/ingredients';
import { MAX_RECIPE_ITEMS, type Recipe, recipeInputSchema } from '@scorns/shared/recipes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { Check, Plus, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { RECIPES_KEY } from '@/components/admin/recipe-list';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { saveRecipe } from '@/services/back-office';

type Line = { ingredientId: string; quantity: string; waste: string };

const cell = 'max-md:block max-md:py-1';
const whole = { type: 'number', step: 1, required: true, inputMode: 'numeric' } as const;

export function RecipeEditor({
  recipe,
  ingredients,
}: {
  recipe: Recipe;
  ingredients: Ingredient[];
}) {
  const t = useTranslations('recipes');
  const units = useTranslations('ingredients.units');
  const locale = useLocale() as 'vi' | 'en';
  const queryClient = useQueryClient();
  const written = recipe.recipe;
  const [yieldQty, setYield] = useState(written ? String(written.yieldQty) : '');
  const [packaging, setPackaging] = useState(String(written?.packagingCostVnd ?? 0));
  const [lines, setLines] = useState<Line[]>(
    () =>
      written?.items.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
        waste: String(item.wastePercent),
      })) ?? [],
  );
  const [picked, setPicked] = useState('');
  const save = useMutation({
    mutationFn: (input: Parameters<typeof saveRecipe>[1]) => saveRecipe(recipe.productId, input),
    onSuccess: (saved) => {
      queryClient.setQueryData([...RECIPES_KEY, 'one', recipe.productId], saved);
      queryClient.invalidateQueries({ queryKey: [...RECIPES_KEY, 'list'] });
    },
  });

  const byId = new Map(ingredients.map((item) => [item.id, item]));
  const unused = ingredients.filter((item) => !lines.some((line) => line.ingredientId === item.id));
  // "Saved" stays only until something is changed again.
  const touch = () => {
    if (!save.isIdle) save.reset();
  };
  const change = (id: string, patch: Partial<Line>) => {
    touch();
    setLines(lines.map((line) => (line.ingredientId === id ? { ...line, ...patch } : line)));
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = recipeInputSchema.safeParse({
      yieldQty: Number(yieldQty),
      packagingCostVnd: Number(packaging),
      items: lines.map((line) => ({
        ingredientId: line.ingredientId,
        quantity: Number(line.quantity),
        wastePercent: Number(line.waste),
      })),
    });
    if (input.success) save.mutate(input.data);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      <div className="flex flex-wrap gap-4 rounded-xl border bg-card p-4 shadow-soft">
        <label className="flex flex-col gap-1 text-sm">
          {t('yield')}
          <input
            className={cn(fieldClass, 'w-40')}
            {...whole}
            min={1}
            max={10_000}
            value={yieldQty}
            onChange={(event) => {
              touch();
              setYield(event.target.value);
            }}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('packaging')}
          <input
            className={cn(fieldClass, 'w-40')}
            {...whole}
            min={0}
            max={1_000_000}
            value={packaging}
            onChange={(event) => {
              touch();
              setPackaging(event.target.value);
            }}
          />
        </label>
      </div>

      {lines.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : (
        <Table className="max-md:block">
          <TableHead className="max-md:hidden">
            <tr>
              <TableHeader>{t('head.ingredient')}</TableHeader>
              <TableHeader>{t('head.quantity')}</TableHeader>
              <TableHeader>{t('head.waste')}</TableHeader>
              <TableHeader>{t('head.unitPrice')}</TableHeader>
              <TableHeader>
                <span className="sr-only">{t('head.actions')}</span>
              </TableHeader>
            </tr>
          </TableHead>
          <tbody className="max-md:block">
            {lines.map((line) => {
              const ingredient = byId.get(line.ingredientId);
              if (!ingredient) return null;
              const name = ingredient.name[locale];
              return (
                <TableRow
                  key={line.ingredientId}
                  className="max-md:block max-md:py-2"
                  data-testid="recipe-line"
                >
                  <TableCell className={`${cell} font-semibold`}>{name}</TableCell>
                  <TableCell className={cell}>
                    <span className="flex items-center gap-2">
                      <input
                        className={cn(fieldClass, 'w-28')}
                        {...whole}
                        min={1}
                        max={10_000_000}
                        aria-label={t('quantityOf', { name })}
                        value={line.quantity}
                        onChange={(event) =>
                          change(line.ingredientId, { quantity: event.target.value })
                        }
                      />
                      {units(ingredient.unit)}
                    </span>
                  </TableCell>
                  <TableCell className={cell}>
                    <span className="flex items-center gap-2">
                      <span className="text-muted-foreground md:hidden">{t('head.waste')}</span>
                      <input
                        className={cn(fieldClass, 'w-20')}
                        {...whole}
                        min={0}
                        max={100}
                        aria-label={t('wasteOf', { name })}
                        value={line.waste}
                        onChange={(event) =>
                          change(line.ingredientId, { waste: event.target.value })
                        }
                      />
                      %
                    </span>
                  </TableCell>
                  <TableCell className={`${cell} whitespace-nowrap`}>
                    {formatUnitCost(ingredient.price)}/{units(ingredient.unit)}
                  </TableCell>
                  <TableCell className={cell}>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      aria-label={t('removeLine', { name })}
                      title={t('removeLine', { name })}
                      onClick={() => {
                        touch();
                        setLines(lines.filter((other) => other.ingredientId !== line.ingredientId));
                      }}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </tbody>
        </Table>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select
          className={`${fieldClass} max-w-xs`}
          aria-label={t('pick')}
          value={picked}
          onChange={(event) => setPicked(event.target.value)}
        >
          <option value="">{t('pick')}</option>
          {unused.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name[locale]} ({units(item.unit)})
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          disabled={!picked || lines.length >= MAX_RECIPE_ITEMS}
          onClick={() => {
            touch();
            setLines([...lines, { ingredientId: picked, quantity: '', waste: '0' }]);
            setPicked('');
          }}
        >
          <Plus aria-hidden="true" />
          {t('addLine')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending || lines.length === 0}>
          <Check aria-hidden="true" />
          {t('save')}
        </Button>
        {save.isSuccess && (
          <p role="status" className="text-sm">
            {t('saved')}
          </p>
        )}
        {save.isError && (
          <p role="alert" className="text-destructive text-sm">
            {t('problem.other')}
          </p>
        )}
      </div>
    </form>
  );
}
