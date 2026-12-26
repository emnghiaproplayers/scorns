'use client';

import { formatUnitCost, priceChangePercent } from '@scorns/domain/costing';
import { vnDateKey } from '@scorns/domain/time';
import {
  INGREDIENT_UNITS,
  type Ingredient,
  type IngredientUnit,
  type PriceInput,
} from '@scorns/shared/ingredients';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Change } from '@/components/admin/price-history';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { addIngredient, addPrice, renameIngredient } from '@/services/back-office';

export const INGREDIENTS_KEY = ['admin', 'ingredients'];
const label = 'flex flex-1 flex-col gap-1 text-sm';

/** Saves, refreshes every ingredient list and history, then closes the dialog. */
function useSave<Input>(save: (input: Input) => Promise<unknown>, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: save,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INGREDIENTS_KEY });
      onDone();
    },
  });
}

function Problem({ error }: { error: unknown }) {
  const t = useTranslations('ingredients');
  return error ? (
    <p role="alert" className="text-destructive text-sm">
      {t('problem.other')}
    </p>
  ) : null;
}

/** The pack and the day it starts, with the unit price worked out as they are typed. */
function usePrice(before?: PriceInput) {
  const today = vnDateKey(new Date());
  const [packPrice, setPackPrice] = useState('');
  const [packSize, setPackSize] = useState(before ? String(before.packSize) : '');
  const [from, setFrom] = useState(today);
  const value: PriceInput = {
    packPriceVnd: Number(packPrice),
    packSize: Number(packSize),
    effectiveFrom: from,
  };
  const complete = value.packPriceVnd > 0 && value.packSize > 0;
  return {
    value,
    complete,
    today,
    packPrice,
    setPackPrice,
    packSize,
    setPackSize,
    from,
    setFrom,
  };
}

function PriceFields({
  price,
  unit,
  before,
}: {
  price: ReturnType<typeof usePrice>;
  unit: IngredientUnit;
  before?: PriceInput;
}) {
  const t = useTranslations('ingredients');
  const units = useTranslations('ingredients.units');
  const number = { type: 'number', min: 1, step: 1, required: true, inputMode: 'numeric' } as const;

  return (
    <>
      <div className="flex gap-3">
        <label className={label}>
          {t('packPrice')}
          <input
            className={fieldClass}
            {...number}
            max={1_000_000_000}
            value={price.packPrice}
            onChange={(event) => price.setPackPrice(event.target.value)}
          />
        </label>
        <label className={label}>
          {t('packSize', { unit: units(unit) })}
          <input
            className={fieldClass}
            {...number}
            max={10_000_000}
            value={price.packSize}
            onChange={(event) => price.setPackSize(event.target.value)}
          />
        </label>
      </div>
      <label className={label}>
        {t('from')}
        <input
          className={fieldClass}
          type="date"
          required
          max={price.today}
          value={price.from}
          onChange={(event) => price.setFrom(event.target.value)}
        />
      </label>
      <output className="flex flex-col gap-1 rounded-xl border bg-card p-3">
        <span className="font-semibold text-xl">
          {price.complete ? `${formatUnitCost(price.value)}/${units(unit)}` : '—'}
        </span>
        {before && (
          <span className="text-muted-foreground text-sm">
            {t('before', { price: `${formatUnitCost(before)}/${units(unit)}` })}{' '}
            {price.complete && <Change percent={priceChangePercent(before, price.value)} />}
          </span>
        )}
      </output>
    </>
  );
}

export function PriceForm({ ingredient, onDone }: { ingredient: Ingredient; onDone: () => void }) {
  const t = useTranslations('ingredients');
  const price = usePrice(ingredient.price);
  const save = useSave((input: PriceInput) => addPrice(ingredient.id, input), onDone);

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate(price.value);
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-3">
      <PriceFields price={price} unit={ingredient.unit} before={ingredient.price} />
      <p className="text-muted-foreground text-sm">{t('kept')}</p>
      <Problem error={save.error} />
      <Button type="submit" disabled={save.isPending}>
        <Check aria-hidden="true" />
        {t('savePrice')}
      </Button>
    </form>
  );
}

function NameFields({ name }: { name?: Ingredient['name'] }) {
  const t = useTranslations('ingredients');
  return (['vi', 'en'] as const).map((locale) => (
    <label key={locale} className={label}>
      {t(locale === 'vi' ? 'nameVi' : 'nameEn')}
      <input
        className={fieldClass}
        name={locale}
        defaultValue={name?.[locale]}
        maxLength={80}
        required
      />
    </label>
  ));
}

const readName = (form: HTMLFormElement) => {
  const data = new FormData(form);
  return { vi: String(data.get('vi')), en: String(data.get('en')) };
};

export function NewIngredientForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations('ingredients');
  const units = useTranslations('ingredients.units');
  const [unit, setUnit] = useState<IngredientUnit>('G');
  const price = usePrice();
  const save = useSave(addIngredient, onDone);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate({ name: readName(event.currentTarget), unit, price: price.value });
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-3">
      <NameFields />
      <label className={label}>
        {t('unit')}
        <select
          className={fieldClass}
          value={unit}
          onChange={(event) => setUnit(event.target.value as IngredientUnit)}
        >
          {INGREDIENT_UNITS.map((item) => (
            <option key={item} value={item}>
              {units(item)}
            </option>
          ))}
        </select>
      </label>
      <PriceFields price={price} unit={unit} />
      <p className="text-muted-foreground text-sm">{t('unitFixed')}</p>
      <Problem error={save.error} />
      <Button type="submit" disabled={save.isPending}>
        <Plus aria-hidden="true" />
        {t('create')}
      </Button>
    </form>
  );
}

export function RenameForm({ ingredient, onDone }: { ingredient: Ingredient; onDone: () => void }) {
  const t = useTranslations('ingredients');
  const save = useSave(
    (name: Ingredient['name']) => renameIngredient(ingredient.id, { name }),
    onDone,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(readName(event.currentTarget));
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-3">
      <NameFields name={ingredient.name} />
      <Problem error={save.error} />
      <Button type="submit" disabled={save.isPending}>
        <Check aria-hidden="true" />
        {t('saveName')}
      </Button>
    </form>
  );
}
