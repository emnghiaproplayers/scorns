'use client';

import { GRACE_MINUTES_RANGE, HOLD_MINUTES_RANGE, type StoreSettings } from '@scorns/shared/store';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchSettings, saveSettings } from '@/services/back-office';

const KEY = ['admin', 'settings'];
const card = 'flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-soft';
const label = 'flex flex-1 flex-col gap-1 font-semibold text-sm';

function Fields({ saved }: { saved: StoreSettings }) {
  const t = useTranslations('settings');
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(saved.openingHours.open);
  const [close, setClose] = useState(saved.openingHours.close);
  const [hold, setHold] = useState(String(saved.holdMinutes));
  const [grace, setGrace] = useState(String(saved.pickupGraceMinutes));
  const save = useMutation({
    mutationFn: saveSettings,
    onSuccess: (value) => queryClient.setQueryData(KEY, value),
  });
  const wrongHours = open >= close;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (wrongHours) return;
    save.mutate({
      openingHours: { open, close },
      holdMinutes: Number(hold),
      pickupGraceMinutes: Number(grace),
    });
  }

  return (
    <form onSubmit={submit} onChange={() => save.reset()} className="flex flex-col gap-4">
      <section className={card} aria-labelledby="set-hours">
        <h2 id="set-hours" className="text-2xl">
          {t('hours')}
        </h2>
        <p className="text-muted-foreground text-sm">{t('hoursNote')}</p>
        <div className="flex gap-3">
          <label className={label}>
            {t('open')}
            <input
              className={fieldClass}
              type="time"
              required
              value={open}
              onChange={(event) => setOpen(event.target.value)}
            />
          </label>
          <label className={label}>
            {t('close')}
            <input
              className={fieldClass}
              type="time"
              required
              value={close}
              onChange={(event) => setClose(event.target.value)}
              aria-invalid={wrongHours}
            />
          </label>
        </div>
        {wrongHours && (
          <p role="alert" className="text-destructive text-sm">
            {t('wrongHours')}
          </p>
        )}
      </section>
      <section className={card} aria-labelledby="set-orders">
        <h2 id="set-orders" className="text-2xl">
          {t('orders')}
        </h2>
        <label className={label}>
          {t('hold', HOLD_MINUTES_RANGE)}
          <input
            className={fieldClass}
            type="number"
            required
            {...HOLD_MINUTES_RANGE}
            value={hold}
            onChange={(event) => setHold(event.target.value)}
          />
        </label>
        <label className={label}>
          {t('grace', GRACE_MINUTES_RANGE)}
          <input
            className={fieldClass}
            type="number"
            required
            {...GRACE_MINUTES_RANGE}
            value={grace}
            onChange={(event) => setGrace(event.target.value)}
          />
        </label>
        <p className="text-muted-foreground text-sm">{t('newOrdersOnly')}</p>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending || wrongHours}>
          <Check aria-hidden="true" />
          {t('save')}
        </Button>
        {save.isSuccess && (
          <span role="status" className="font-semibold text-success">
            {t('saved')}
          </span>
        )}
        {save.isError && (
          <span role="alert" className="text-destructive">
            {t('failed')}
          </span>
        )}
      </div>
    </form>
  );
}

export function SettingsForm() {
  const t = useTranslations('settings');
  const settings = useQuery({ queryKey: KEY, queryFn: fetchSettings, retry: false });
  if (settings.isPending) return <LoadingBlock label={t('loading')} />;
  if (settings.isError) return <p className="text-destructive">{t('failed')}</p>;
  return <Fields saved={settings.data} />;
}
