'use client';

import { isFreshlyOut } from '@scorns/domain/bake-batch';
import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import type { OvenBoard as Board, OvenBatch } from '@scorns/shared/bakes';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { HoldButton } from '@/components/shop/hold-button';
import { ProductPhoto } from '@/components/shop/product-photo';
import { Badge } from '@/components/ui/badge';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchOvenBoard } from '@/services/oven';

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

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {board.data.batches.map((batch) => {
        const minutes = Math.ceil((new Date(batch.scheduledOutAt).getTime() - now) / 60_000);
        const out = batch.status === 'OUT' || batch.status === 'SOLD_OUT';
        const fresh = isFreshlyOut(
          { status: batch.status, outAt: batch.outAt ? new Date(batch.outAt) : null },
          new Date(),
        );
        const soldOut = batch.status === 'SOLD_OUT' || batch.available < 1;
        return (
          <li
            key={batch.id}
            className="flex flex-col gap-3 rounded-lg border bg-card p-3"
            data-testid="oven-card"
            data-batch={batch.id}
          >
            <ProductPhoto
              url={batch.imageUrl ?? undefined}
              alt=""
              width={480}
              missing={t('noPhoto')}
            />
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-xl">
                <Link
                  href={`/menu/${batch.productSlug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {batch.productName[locale]}
                </Link>
              </h2>
              <Badge variant={fresh ? 'fresh' : out ? 'default' : 'secondary'}>
                {fresh ? t('fresh') : t(`status.${batch.status}`)}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">
              {t('outAt', { time: formatVnTime(new Date(batch.scheduledOutAt)) })}
              {!out && minutes > 0 ? ` · ${t('inMinutes', { minutes })}` : ''}
            </p>
            <p className="text-2xl tabular-nums" data-testid="oven-left" aria-live="polite">
              {soldOut ? t('soldOut') : t('left', { count: batch.available })}
            </p>
            <div className="mt-auto flex items-center justify-between gap-2">
              <strong>{formatVnd(batch.unitPriceVnd)}</strong>
              {!soldOut && (
                <HoldButton
                  bakeBatchId={batch.id}
                  productSlug={batch.productSlug}
                  productName={batch.productName}
                  unitPriceVnd={batch.unitPriceVnd}
                  scheduledOutAt={batch.scheduledOutAt}
                  available={batch.available}
                  opensAt={batch.publicReserveFrom}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
