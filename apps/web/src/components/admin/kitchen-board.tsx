'use client';

import { sortForKitchen } from '@scorns/domain/bake-batch';
import { formatVnTime, vnDateKey } from '@scorns/domain/time';
import type { BakeBatch, BatchAction } from '@scorns/shared/bakes';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { actOnBake, fetchBakes } from '@/services/admin-bakes';
import { ApiError } from '@/services/admin-catalog';
import { fetchOvenBoard } from '@/services/oven';

const clockText = (seconds: number) => {
  const total = Math.abs(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
};

/** The kitchen's day: big cards, one big button each, a clock to the time out. No reloads. */
export function KitchenBoard({ apiOrigin }: { apiOrigin: string }) {
  const t = useTranslations('kitchen');
  const common = useTranslations('admin');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const [problem, setProblem] = useState<string | null>(null);
  const today = vnDateKey(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const bakes = useQuery({
    queryKey: ['admin', 'bakes', today],
    queryFn: () => fetchBakes(today),
    refetchInterval: 30_000,
    retry: false,
  });

  // Customers holding portions changes the numbers here too: listen to the same room as the shop.
  const oven = useQuery({ queryKey: ['oven'], queryFn: fetchOvenBoard, staleTime: 60_000 });
  const branchId = oven.data?.branchId;
  useEffect(() => {
    if (!branchId) return;
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    socket.on('connect', () => {
      socket.emit('oven:watch', { branchId });
      queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] });
    });
    socket.on('oven:batch-updated', () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] }),
    );
    return () => {
      socket.close();
    };
  }, [apiOrigin, branchId, queryClient]);

  const step = useMutation({
    mutationFn: ({ id, action }: { id: string; action: BatchAction }) => actOnBake(id, action),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'bakes'] }),
    onError: (failure) =>
      setProblem(
        failure instanceof ApiError && failure.status === 409 ? t('stepRefused') : t('stepFailed'),
      ),
  });

  const status = bakes.error instanceof ApiError ? bakes.error.status : null;
  useEffect(() => {
    if (status === 401) router.replace('/login');
  }, [status, router]);

  if (bakes.isPending || status === 401) return <LoadingBlock label={t('loading')} />;
  if (status === 403) return <p className="text-destructive">{t('noAccess')}</p>;
  if (bakes.isError) return <p className="text-destructive">{common('error')}</p>;

  const batches = sortForKitchen(bakes.data.filter((batch) => batch.status !== 'CANCELLED'));

  const card = (batch: BakeBatch) => {
    const seconds = Math.round((new Date(batch.scheduledOutAt).getTime() - now) / 1000);
    const late = seconds < 0 && (batch.status === 'PLANNED' || batch.status === 'BAKING');
    const action: BatchAction | null =
      batch.status === 'PLANNED' ? 'START' : batch.status === 'BAKING' ? 'OUT' : null;
    return (
      <li
        key={batch.id}
        className={`flex flex-col gap-4 rounded-lg border-2 bg-card p-5 ${late ? 'border-destructive' : batch.status === 'BAKING' ? 'border-primary' : ''}`}
        data-testid="kitchen-card"
        data-batch={batch.id}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-3xl">{batch.productName[locale]}</h2>
          <Badge variant={batch.status === 'BAKING' ? 'default' : 'secondary'}>
            {t(`status.${batch.status}`)}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          {t('outAt', { time: formatVnTime(new Date(batch.scheduledOutAt)) })}
          {batch.bakeMinutes ? ` · ${t('bakeMinutes', { minutes: batch.bakeMinutes })}` : ''}
        </p>
        {action && (
          <p
            className={`font-mono text-5xl tabular-nums ${late ? 'text-destructive' : ''}`}
            role="timer"
            aria-label={late ? t('late') : t('countdown')}
          >
            {late ? `+${clockText(seconds)}` : clockText(seconds)}
          </p>
        )}
        <p className="text-xl">
          {t('stock', {
            held: batch.reservedQty,
            left: batch.available,
            quantity: batch.quantity,
          })}
        </p>
        {action && (
          <Button
            type="button"
            size="lg"
            className="h-16 text-xl"
            disabled={step.isPending}
            onClick={() => {
              setProblem(null);
              step.mutate({ id: batch.id, action });
            }}
          >
            {t(`action.${action}`)}
          </Button>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin" className="text-muted-foreground underline underline-offset-4">
        {t('back')}
      </Link>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      {batches.length === 0 ? (
        <p className="text-muted-foreground">
          {t('empty')}{' '}
          <Link href="/admin/bakes" className="underline underline-offset-4">
            {t('plan')}
          </Link>
        </p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">{batches.map(card)}</ul>
      )}
    </div>
  );
}
