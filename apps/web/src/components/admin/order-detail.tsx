'use client';

import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { OrderActions } from '@/components/admin/order-actions';
import { DeliveryInfo } from '@/components/shop/delivery-info';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { ApiError } from '@/services/admin-catalog';
import { fetchStaffOrder } from '@/services/admin-orders';

/** One order for the counter: its steps, its history, and a slip to print (CSS print, no extra tool). */
export function OrderDetail({ code }: { code: string }) {
  const t = useTranslations('adminOrders');
  const orderT = useTranslations('order');
  const common = useTranslations('admin');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const order = useQuery({
    queryKey: ['admin', 'orders', code],
    queryFn: () => fetchStaffOrder(code),
    refetchInterval: 15_000,
    retry: false,
  });
  const status = order.error instanceof ApiError ? order.error.status : null;
  useEffect(() => {
    if (status === 401) router.replace('/login');
  }, [status, router]);

  if (order.isPending || status === 401) return <LoadingBlock label={t('loading')} />;
  if (status === 403) return <p className="text-destructive">{t('noAccess')}</p>;
  if (status === 404) return <p role="alert">{t('notFound')}</p>;
  if (order.isError) return <p className="text-destructive">{common('error')}</p>;
  const data = order.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href="/admin/orders" className="text-muted-foreground underline underline-offset-4">
          {t('backToBoard')}
        </Link>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          {t('print')}
        </Button>
      </div>

      <section className="flex flex-col gap-3 rounded-md border bg-card p-4" data-testid="slip">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-4xl">{data.code}</h1>
          <Badge>{orderT(`status.${data.status}`)}</Badge>
          <Badge variant="secondary">
            {t(data.fulfillment === 'DELIVERY' ? 'delivery' : 'pickup')}
          </Badge>
        </div>
        <p>
          {t('customer')}: <strong>{data.customerName}</strong>
        </p>
        <ul className="flex flex-col gap-1">
          {data.items.map((item) => (
            <li key={item.bakeBatchId}>
              {item.quantity} × {item.productName[locale]}{' '}
              <span className="text-muted-foreground text-sm">
                ({orderT('batchAt', { time: formatVnTime(new Date(item.scheduledOutAt)) })})
              </span>
            </li>
          ))}
        </ul>
        <DeliveryInfo
          fulfillment={data.fulfillment}
          requestedAt={data.requestedAt}
          delivery={data.delivery}
        />
        <p className="text-xl">
          {orderT('total')}: <strong>{formatVnd(data.totalVnd)}</strong>
        </p>
        <p className="text-muted-foreground text-sm">
          {t('placedAt', { time: formatVnTime(new Date(data.createdAt)) })}
        </p>
      </section>

      <div className="print:hidden">
        <OrderActions
          code={data.code}
          status={data.status}
          fulfillment={data.fulfillment}
          size="default"
        />
      </div>

      <section aria-labelledby="history" className="flex flex-col gap-2 print:hidden">
        <h2 id="history" className="text-2xl">
          {t('history')}
        </h2>
        <ol className="flex flex-col gap-1" data-testid="history">
          {data.history.map((line) => (
            <li key={`${line.toStatus}-${line.createdAt}`} className="text-sm">
              <span className="tabular-nums">{formatVnTime(new Date(line.createdAt))}</span>{' '}
              {line.fromStatus ? `${orderT(`status.${line.fromStatus}`)} → ` : ''}
              <strong>{orderT(`status.${line.toStatus}`)}</strong>{' '}
              <span className="text-muted-foreground">
                {line.actorId ? t('byStaff') : t('bySystem')}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
