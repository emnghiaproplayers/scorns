'use client';

import { applyBatchAction } from '@scorns/domain/bake-batch';
import { formatVnTime, vnDateKey } from '@scorns/domain/time';
import type { BakeBatch, BatchAction } from '@scorns/shared/bakes';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { BakeForm } from '@/components/admin/bake-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { usePaged } from '@/hooks/use-paged';
import { actOnBake, fetchBakes } from '@/services/admin-bakes';
import { ApiError } from '@/services/admin-catalog';

const ACTIONS: { action: BatchAction; label: string }[] = [
  { action: 'START', label: 'start' },
  { action: 'OUT', label: 'out' },
  { action: 'CANCEL', label: 'cancel' },
];

/** The oven plan of one day. Dialogs and buttons update the list in place: no page reloads. */
export function BakeAdmin() {
  const t = useTranslations('adminBakes');
  const common = useTranslations('admin');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => vnDateKey(new Date()));
  // `null` = closed, 'new' = empty form, a batch = editing it.
  const [editing, setEditing] = useState<BakeBatch | 'new' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const bakes = useQuery({ queryKey: ['admin', 'bakes', date], queryFn: () => fetchBakes(date) });

  const step = useMutation({
    mutationFn: ({ id, action }: { id: string; action: BatchAction }) => actOnBake(id, action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] }),
    onError: (failure) => {
      setProblem(
        failure instanceof ApiError && failure.status === 409 ? t('stepRefused') : t('stepFailed'),
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] });
    },
  });

  const paged = usePaged(bakes.data ?? [], 10);
  const status = bakes.error instanceof ApiError ? bakes.error.status : null;
  useEffect(() => {
    if (status === 401) router.replace('/login');
  }, [status, router]);

  if (bakes.isPending || status === 401) {
    return <LoadingBlock label={t('loading')} />;
  }
  if (status === 403) return <p className="text-destructive">{t('noAccess')}</p>;
  if (bakes.isError) return <p className="text-destructive">{common('error')}</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="flex flex-col gap-1 text-sm">
          {t('day')}
          <input
            type="date"
            value={date}
            onChange={(event) => {
              if (!event.target.value) return;
              setDate(event.target.value);
              paged.setPage(1);
            }}
            className="h-11 rounded-md border bg-card px-3"
          />
        </label>
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden="true" />
          {t('add')}
        </Button>
      </div>

      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      {bakes.data.length === 0 && <p className="text-muted-foreground">{t('empty')}</p>}
      <ul className="flex flex-col gap-3">
        {paged.shown.map((batch) => (
          <li
            key={batch.id}
            className="flex flex-col gap-3 rounded-md border bg-card p-3"
            data-testid="bake-row"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl tabular-nums">
                {formatVnTime(new Date(batch.scheduledOutAt))}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{batch.productName[locale]}</p>
                <p className="text-muted-foreground text-sm">
                  {t('stock', {
                    available: batch.available,
                    quantity: batch.quantity,
                    reserved: batch.reservedQty,
                    sold: batch.soldQty,
                  })}
                  {batch.bakeMinutes
                    ? ` · ${t('bakeMinutes', { minutes: batch.bakeMinutes })}`
                    : ''}
                </p>
              </div>
              <Badge variant={batch.status === 'CANCELLED' ? 'secondary' : 'default'}>
                {t(`status.${batch.status}`)}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {ACTIONS.filter(({ action }) => applyBatchAction(batch.status, action)).map(
                ({ action, label }) => (
                  <Button
                    key={action}
                    size="sm"
                    className="sm:w-44"
                    variant={action === 'CANCEL' ? 'outline' : 'default'}
                    disabled={step.isPending}
                    onClick={() => {
                      setProblem(null);
                      step.mutate({ id: batch.id, action });
                    }}
                  >
                    {t(`action.${label}`)}
                  </Button>
                ),
              )}
              {(batch.status === 'PLANNED' || batch.status === 'BAKING') && (
                <Button
                  size="sm"
                  variant="outline"
                  className="sm:w-44"
                  onClick={() => setEditing(batch)}
                >
                  <Pencil aria-hidden="true" />
                  {t('edit')}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Pager {...paged} />

      {editing && (
        <BakeForm
          batch={editing === 'new' ? null : editing}
          defaultDate={date}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
