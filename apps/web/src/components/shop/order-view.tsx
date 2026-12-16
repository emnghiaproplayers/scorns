'use client';

import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { fetchOrder } from '@/services/orders';

/** Seconds left until `iso`, counting down once a second. */
function useCountdown(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000)) : null;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function OrderView({ id }: { id: string }) {
  const t = useTranslations('order');
  const locale = useLocale() as 'vi' | 'en';
  const order = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrder(id),
    // Picks up the payment or the expiry without a reload.
    refetchInterval: 5000,
    retry: false,
  });
  const left = useCountdown(order.data?.holdExpiresAt ?? null);

  if (order.isPending) return <p>{t('loading')}</p>;
  if (order.isError || !order.data) return <p role="alert">{t('notFound')}</p>;
  const data = order.data;
  const waiting = data.status === 'PENDING_PAYMENT';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl">{t('title', { code: data.code })}</h1>
        <Badge>{t(`status.${data.status}`)}</Badge>
      </div>

      {waiting && left !== null && (
        <p role="timer" className="text-xl">
          {left > 0 ? t('holdLeft', { time: clock(left) }) : t('holdOver')}
        </p>
      )}

      <ul className="flex flex-col gap-2" data-testid="order-items">
        {data.items.map((item) => (
          <li key={item.bakeBatchId} className="rounded-md border bg-card p-3">
            <span className="font-medium">
              {item.quantity} × {item.productName[locale]}
            </span>{' '}
            <span className="text-muted-foreground text-sm">
              ({t('batchAt', { time: formatVnTime(new Date(item.scheduledOutAt)) })},{' '}
              {formatVnd(item.unitPriceVnd)})
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xl">
        {t('total')}: <strong>{formatVnd(data.totalVnd)}</strong>
      </p>
      {waiting && <p className="text-muted-foreground text-sm">{t('payNote')}</p>}
    </div>
  );
}
