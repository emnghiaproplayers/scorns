'use client';

import { formatVnd } from '@scorns/domain/money';
import { MAX_PER_BATCH } from '@scorns/domain/order';
import { planReorder } from '@scorns/domain/reorder';
import { formatVnTime } from '@scorns/domain/time';
import type { Order } from '@scorns/shared/orders';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { addToCart } from '@/services/cart';
import { fetchMyOrders } from '@/services/orders';
import { fetchOvenBoard } from '@/services/oven';
import { formatDay } from '@/utils/format-date';

const PER_PAGE = 5;

/** The signed-in person's orders, newest first, each one tap from being in the cart again. */
export function MyOrders() {
  const t = useTranslations('myOrders');
  const orderT = useTranslations('order');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const orders = useQuery({
    queryKey: ['my-orders', page],
    queryFn: () => fetchMyOrders({ page, pageSize: PER_PAGE }),
    placeholderData: keepPreviousData,
  });

  const signedOut = orders.data === null;
  useEffect(() => {
    if (signedOut) router.replace('/login');
  }, [signedOut, router]);

  const reorder = useMutation({
    mutationFn: async (order: Order) => {
      // One read of today's board covers every item of the order.
      const board = await fetchOvenBoard();
      const plan = planReorder(order.items, board.batches, new Date());
      let added = 0;
      for (const line of plan.lines) {
        const batch = board.batches.find((item) => item.id === line.bakeBatchId);
        if (!batch) continue;
        const max = Math.min(MAX_PER_BATCH, batch.available);
        for (let i = 0; i < line.quantity; i++) {
          const fitted = addToCart(
            {
              bakeBatchId: batch.id,
              productSlug: batch.productSlug,
              productName: batch.productName,
              unitPriceVnd: batch.unitPriceVnd,
              scheduledOutAt: batch.scheduledOutAt,
              imageUrl: batch.imageUrl,
            },
            max,
          );
          if (fitted) added += 1;
        }
      }
      const missing = order.items
        .filter((item) => plan.missing.includes(item.productSlug))
        .map((item) => item.productName[locale]);
      return { added, missing: [...new Set(missing)] };
    },
    onSuccess: ({ added, missing }) => {
      toast(
        <span>
          {added > 0 && (
            <span className="font-semibold text-success">{t('added', { count: added })} </span>
          )}
          {missing.length > 0 && <span>{t('missing', { names: missing.join(', ') })} </span>}
          {added === 0 && missing.length === 0 && <span>{t('alreadyFull')} </span>}
          <Link href="/cart" className="font-bold underline underline-offset-4">
            {t('viewCart')}
          </Link>
        </span>,
        added > 0 ? 'success' : 'info',
      );
    },
    onError: () => toast(t('reorderFailed'), 'error'),
  });

  if (orders.isPending || signedOut) return <LoadingBlock label={t('loading')} />;
  if (orders.isError || !orders.data) {
    return (
      <p role="alert" className="text-destructive">
        {t('failed')}
      </p>
    );
  }
  const { items, total } = orders.data;
  if (total === 0) {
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
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {items.map((order) => (
          <li
            key={order.id}
            className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-soft"
            data-testid="my-order"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <strong className="font-mono text-lg">{order.code}</strong>
                <Badge variant="secondary">{orderT(`status.${order.status}`)}</Badge>
              </span>
              <span className="text-muted-foreground text-sm">
                {formatDay(order.createdAt, locale)} · {formatVnTime(new Date(order.createdAt))}
              </span>
            </div>
            <p>
              {order.items
                .map((item) => `${item.quantity} × ${item.productName[locale]}`)
                .join(' · ')}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{formatVnd(order.totalVnd)}</strong>
              <span className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/orders/${order.id}`}>{t('detail')}</Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={reorder.isPending}
                  onClick={() => reorder.mutate(order)}
                >
                  <RotateCcw aria-hidden="true" />
                  {t('reorder')}
                </Button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Pager page={page} pageCount={Math.ceil(total / PER_PAGE)} setPage={setPage} />
    </div>
  );
}
