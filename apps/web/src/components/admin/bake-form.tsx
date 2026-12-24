'use client';

import { formatVnTime, fromVnLocal, vnDateKey } from '@scorns/domain/time';
import type { BakeBatch } from '@scorns/shared/bakes';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { createBake, updateBake } from '@/services/admin-bakes';
import { ApiError, fetchAdminProducts } from '@/services/admin-catalog';

/** Plan a new batch or change one that is not out yet. Times are typed in Vietnam time. */
export function BakeForm({
  batch,
  defaultDate,
  onClose,
}: {
  batch: BakeBatch | null;
  defaultDate: string;
  onClose: () => void;
}) {
  const t = useTranslations('adminBakes');
  const locale = useLocale() as 'vi' | 'en';
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const out = batch ? new Date(batch.scheduledOutAt) : null;
  const [productId, setProductId] = useState(batch?.productId ?? '');
  const [quantity, setQuantity] = useState(batch ? String(batch.quantity) : '');
  const [date, setDate] = useState(out ? vnDateKey(out) : defaultDate);
  const [time, setTime] = useState(out ? formatVnTime(out) : '');
  const [error, setError] = useState<string | null>(null);
  const products = useQuery({ queryKey: ['admin', 'products'], queryFn: fetchAdminProducts });

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const save = useMutation({
    mutationFn: (input: { productId: string; quantity: number; scheduledOutAt: string }) =>
      batch
        ? updateBake(batch.id, { quantity: input.quantity, scheduledOutAt: input.scheduledOutAt })
        : createBake(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] });
      onClose();
    },
    onError: (failure) => {
      const code = failure instanceof ApiError ? failure.code : '';
      setError(
        code === 'BELOW_COMMITTED'
          ? t('belowCommitted')
          : code === 'BATCH_LOCKED'
            ? t('locked')
            : code === 'NOT_RESERVABLE'
              ? t('notReservable')
              : t('saveFailed'),
      );
    },
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const instant = fromVnLocal(date, time);
    const amount = Number(quantity);
    if (!productId || !instant || !Number.isInteger(amount) || amount < 1 || amount > 500) {
      setError(t('checkFields'));
      return;
    }
    save.mutate({ productId, quantity: amount, scheduledOutAt: instant.toISOString() });
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto w-[min(28rem,94vw)] rounded-lg border bg-background p-5 text-foreground backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <h2 className="text-2xl">{batch ? t('editTitle') : t('addTitle')}</h2>
        <label className="flex flex-col gap-1">
          {t('product')}
          <select
            className={fieldClass}
            value={productId}
            disabled={Boolean(batch)}
            onChange={(event) => setProductId(event.target.value)}
          >
            <option value="">{t('chooseProduct')}</option>
            {products.data
              ?.filter(
                (product) =>
                  (product.isActive && product.reservable) || product.id === batch?.productId,
              )
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name[locale]}
                </option>
              ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          {t('quantity')}
          <input
            className={fieldClass}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value.replace(/\D/g, ''))}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            {t('day')}
            <input
              type="date"
              className={fieldClass}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('outTime')}
            <input
              type="time"
              className={fieldClass}
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </label>
        </div>
        <p className="text-muted-foreground text-sm">{t('timeHint')}</p>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
            {t('cancel')}
          </Button>
          <Button type="submit" disabled={save.isPending}>
            <Check aria-hidden="true" />
            {t('save')}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
