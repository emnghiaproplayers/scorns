'use client';

import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { DeliveryInfo } from '@/components/shop/delivery-info';
import { Badge } from '@/components/ui/badge';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchOrder } from '@/services/orders';
import { formatDay } from '@/utils/format-date';

/** Seconds left until `iso`, counting down once a second. */
function useCountdown(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000)) : null;
}

/** Asks for the order again the moment the API says it was paid. Polling stays as the fallback. */
function usePaymentSignal(apiOrigin: string, orderId: string, token: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!token) return;
    // Socket.io connects to the API directly; rewrites cannot proxy WebSockets.
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    // Again after every reconnect: the server forgets rooms when the connection drops.
    socket.on('connect', () => socket.emit('order:watch', { orderId, token }));
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    socket.on('payment:received', refresh);
    socket.on('order:expired', refresh);
    return () => {
      socket.close();
    };
  }, [apiOrigin, orderId, token, queryClient]);
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function OrderView({ id, apiOrigin }: { id: string; apiOrigin: string }) {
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
  usePaymentSignal(apiOrigin, id, order.data?.watchToken ?? null);

  if (order.isPending) return <LoadingBlock label={t('loading')} />;
  if (order.isError || !order.data) return <p role="alert">{t('notFound')}</p>;
  const data = order.data;
  const waiting = data.status === 'PENDING_PAYMENT';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl">{t('title', { code: data.code })}</h1>
        <Badge>
          {data.status === 'READY' && data.fulfillment === 'DELIVERY'
            ? t('readyDelivery')
            : t(`status.${data.status}`)}
        </Badge>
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
      <DeliveryInfo
        fulfillment={data.fulfillment}
        requestedAt={data.requestedAt}
        delivery={data.delivery}
      />
      {(data.shippingVnd > 0 || data.discountVnd > 0) && (
        <p className="text-muted-foreground">
          {t('subtotal')}: {formatVnd(data.subtotalVnd)}
          {data.shippingVnd > 0 && ` · ${t('shipping')}: ${formatVnd(data.shippingVnd)}`}
          {data.discountVnd > 0 && ` · ${t('discount')}: −${formatVnd(data.discountVnd)}`}
        </p>
      )}
      <p className="text-xl">
        {t('total')}: <strong>{formatVnd(data.totalVnd)}</strong>
      </p>
      {data.status === 'PAID' && (
        <p role="status" className="text-success text-xl">
          {t(data.fulfillment === 'DELIVERY' ? 'paidDeliveryMessage' : 'paidMessage')}
        </p>
      )}
      {(data.status === 'OUT_FOR_DELIVERY' || data.status === 'DELIVERED') && (
        <p role="status" className="text-success text-xl">
          {t(data.status === 'DELIVERED' ? 'deliveredMessage' : 'onTheWayMessage')}
        </p>
      )}
      {data.status === 'EXPIRED' && (
        <div className="flex flex-col items-start gap-2">
          <p role="status" className="text-muted-foreground">
            {t('expiredMessage')}
          </p>
          <Link href="/menu" className="underline underline-offset-4">
            {t('orderAgain')}
          </Link>
        </div>
      )}
      {(data.status === 'NO_SHOW' || data.status === 'CANCELLED') && (
        <section
          aria-labelledby="voucher"
          className="flex flex-col gap-2 rounded-md border bg-card p-4"
        >
          <p role="status" className="text-muted-foreground">
            {t(data.status === 'NO_SHOW' ? 'noShowMessage' : 'cancelledMessage')}
          </p>
          {data.voucher && (
            <>
              <h2 id="voucher" className="text-2xl">
                {t('voucherTitle')}
              </h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">{t('voucherCode')}</dt>
                <dd className="font-mono font-semibold" data-testid="voucher-code">
                  {data.voucher.code}
                </dd>
                <dt className="text-muted-foreground">{t('voucherValue')}</dt>
                <dd>{formatVnd(data.voucher.valueVnd)}</dd>
              </dl>
              <p className="text-muted-foreground text-sm">
                {t('voucherExpires', { date: formatDay(data.voucher.expiresAt, locale) })}
              </p>
            </>
          )}
        </section>
      )}
      {data.status === 'NEEDS_REFUND' && <p role="status">{t('refundMessage')}</p>}
      {waiting && !data.payment && <p className="text-muted-foreground text-sm">{t('payOff')}</p>}
      {data.payment && left !== 0 && (
        <section
          aria-labelledby="pay"
          className="flex flex-col gap-3 rounded-md border bg-card p-4"
        >
          <h2 id="pay" className="text-2xl">
            {t('payTitle')}
          </h2>
          <p className="text-muted-foreground text-sm">{t('payHint')}</p>
          {/* biome-ignore lint/performance/noImgElement: a generated QR, not a photo to optimise */}
          <img
            src={data.payment.qrUrl}
            alt={t('qrAlt', { code: data.payment.transferNote })}
            width={240}
            height={240}
            className="self-center rounded-md bg-white object-contain p-2"
          />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">{t('bank')}</dt>
            <dd>{data.payment.bankCode}</dd>
            <dt className="text-muted-foreground">{t('account')}</dt>
            <dd className="tabular-nums">{data.payment.accountNumber}</dd>
            <dt className="text-muted-foreground">{t('amount')}</dt>
            <dd>{formatVnd(data.payment.amountVnd)}</dd>
            <dt className="text-muted-foreground">{t('note')}</dt>
            <dd className="font-mono font-semibold">{data.payment.transferNote}</dd>
          </dl>
          <p className="text-muted-foreground text-sm">{t('testMode')}</p>
        </section>
      )}
    </div>
  );
}
