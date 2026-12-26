'use client';

import { isFreshlyOut } from '@scorns/domain/bake-batch';
import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import type { OvenBoard as Board, OvenBatch } from '@scorns/shared/bakes';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  CircleCheck,
  CircleSlash,
  Clock,
  Flame,
  Hourglass,
  type LucideIcon,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { HoldButton } from '@/components/shop/hold-button';
import { ProductPhoto } from '@/components/shop/product-photo';
import { Badge } from '@/components/ui/badge';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { usePaged } from '@/hooks/use-paged';
import { fetchOvenBoard } from '@/services/oven';

type Status = 'FRESH' | 'OUT' | 'BAKING' | 'PLANNED' | 'SOLD_OUT';

const STATUS_ORDER: Status[] = ['FRESH', 'OUT', 'BAKING', 'PLANNED', 'SOLD_OUT'];

const STATUS_STYLE: Record<Status, { icon: LucideIcon; tone: string }> = {
  FRESH: { icon: Sparkles, tone: 'border-mustard bg-mustard text-espresso' },
  OUT: { icon: CircleCheck, tone: 'border-success bg-success text-card' },
  BAKING: { icon: Flame, tone: 'border-primary bg-primary text-primary-foreground' },
  PLANNED: { icon: CalendarClock, tone: 'bg-secondary text-secondary-foreground' },
  SOLD_OUT: { icon: CircleSlash, tone: 'border-dashed bg-muted text-foreground' },
};

/** From this many portions down, the card says so. */
const LOW_STOCK = 3;

/** The clock, ticking often enough for minute countdowns. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Patches the numbers the moment the API says they changed. */
function useStockUpdates(apiOrigin: string, branchId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!branchId) return;
    // Socket.io connects to the API directly; rewrites cannot proxy WebSockets.
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    socket.on('connect', () => {
      socket.emit('oven:watch', { branchId });
      // Anything that happened while we were away is read again, so no change is missed.
      queryClient.invalidateQueries({ queryKey: ['oven'] });
    });
    socket.on('oven:batch-updated', ({ batchId, available, status }) => {
      const board = queryClient.getQueryData<Board>(['oven']);
      const known = board?.batches.find((batch) => batch.id === batchId);
      if (!board || !known || known.status !== status || status === 'CANCELLED') {
        // A new, withdrawn or moved batch (for example just out of the oven): read the whole board.
        queryClient.invalidateQueries({ queryKey: ['oven'] });
        return;
      }
      queryClient.setQueryData<Board>(['oven'], {
        ...board,
        batches: board.batches.map((batch) =>
          batch.id === batchId
            ? { ...batch, available, status: status as OvenBatch['status'] }
            : batch,
        ),
      });
    });
    return () => {
      socket.close();
    };
  }, [apiOrigin, branchId, queryClient]);
}

export function OvenBoard({ apiOrigin }: { apiOrigin: string }) {
  const t = useTranslations('oven');
  const locale = useLocale() as 'vi' | 'en';
  const now = useNow();
  const board = useQuery({
    queryKey: ['oven'],
    queryFn: fetchOvenBoard,
    // The fallback when the socket is down.
    refetchInterval: 30_000,
  });
  useStockUpdates(apiOrigin, board.data?.branchId);
  const paged = usePaged(board.data?.batches ?? [], 9);

  if (board.isPending) return <LoadingBlock label={t('loading')} />;
  if (board.isError) return <p role="alert">{t('failed')}</p>;
  if (board.data.batches.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t('empty')}{' '}
        <Link href="/menu" className="underline underline-offset-4">
          {t('menu')}
        </Link>
      </p>
    );
  }

  const statusOf = (batch: OvenBatch): Status => {
    const fresh = isFreshlyOut(
      { status: batch.status, outAt: batch.outAt ? new Date(batch.outAt) : null },
      new Date(),
    );
    if (batch.status === 'SOLD_OUT' || batch.available < 1) return 'SOLD_OUT';
    if (fresh) return 'FRESH';
    return batch.status === 'OUT' ? 'OUT' : batch.status === 'BAKING' ? 'BAKING' : 'PLANNED';
  };
  const batches = board.data.batches;

  return (
    <div className="flex flex-col gap-5">
      {/* How the day looks, at a glance. */}
      <ul className="flex flex-wrap gap-2">
        {STATUS_ORDER.map((status) => {
          const count = batches.filter((batch) => statusOf(batch) === status).length;
          if (count === 0) return null;
          const { icon: Icon, tone } = STATUS_STYLE[status];
          return (
            <li
              key={status}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold text-sm ${tone}`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {status === 'FRESH' ? t('fresh') : t(`status.${status}`)}
              <span className="rounded-full bg-card px-2 text-foreground text-xs tabular-nums">
                {count}
              </span>
            </li>
          );
        })}
      </ul>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {paged.shown.map((batch) => {
          const status = statusOf(batch);
          const { icon: Icon, tone } = STATUS_STYLE[status];
          const minutes = Math.ceil((new Date(batch.scheduledOutAt).getTime() - now) / 60_000);
          const waiting = batch.status === 'PLANNED' || batch.status === 'BAKING';
          const soldOut = status === 'SOLD_OUT';
          return (
            <li
              key={batch.id}
              className={`flex flex-col gap-3 rounded-2xl border-2 bg-card p-3 shadow-soft ${
                status === 'FRESH' ? 'animate-puff border-mustard' : ''
              } ${status === 'BAKING' ? 'border-ring' : ''} ${soldOut ? 'border-dashed' : ''}`}
              data-testid="oven-card"
              data-batch={batch.id}
            >
              <div className="relative">
                <div className={soldOut ? 'opacity-55 grayscale' : ''}>
                  <ProductPhoto
                    url={batch.imageUrl ?? undefined}
                    alt=""
                    width={480}
                    missing={t('noPhoto')}
                  />
                </div>
                <span
                  className={`absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-bold text-xs uppercase tracking-wide shadow-soft ${tone}`}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {status === 'FRESH' ? t('fresh') : t(`status.${status}`)}
                </span>
                <span className="absolute right-2 bottom-2 rounded-full bg-card px-3 py-1 font-semibold text-sm tabular-nums shadow-soft">
                  {formatVnd(batch.unitPriceVnd)}
                </span>
              </div>

              <h2 className="text-xl">
                <Link
                  href={`/menu/${batch.productSlug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {batch.productName[locale]}
                </Link>
              </h2>

              <p className="flex flex-wrap gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-1">
                  <Clock className="size-3.5 text-ring" aria-hidden="true" />
                  {t('outAt', { time: formatVnTime(new Date(batch.scheduledOutAt)) })}
                </span>
                {waiting && minutes > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed px-2 py-1">
                    <Hourglass className="size-3.5 text-ring" aria-hidden="true" />
                    {t('inMinutes', { minutes })}
                  </span>
                )}
                {!soldOut && batch.available <= LOW_STOCK && (
                  <Badge variant="destructive">{t('lastFew')}</Badge>
                )}
              </p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-dashed pt-3">
                <p
                  className={`rounded-lg border-[1.5px] px-3 py-1 font-heading text-xl tabular-nums ${
                    soldOut ? 'border-dashed text-muted-foreground' : 'border-ring'
                  }`}
                  data-testid="oven-left"
                  aria-live="polite"
                >
                  {soldOut ? t('soldOut') : t('left', { count: batch.available })}
                </p>
                {!soldOut && (
                  <HoldButton
                    bakeBatchId={batch.id}
                    productSlug={batch.productSlug}
                    productName={batch.productName}
                    unitPriceVnd={batch.unitPriceVnd}
                    scheduledOutAt={batch.scheduledOutAt}
                    imageUrl={batch.imageUrl}
                    available={batch.available}
                    opensAt={batch.publicReserveFrom}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Pager {...paged} />
    </div>
  );
}
