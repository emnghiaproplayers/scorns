'use client';

import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import type { StaffOrder } from '@scorns/shared/orders';
import type { ClientToServerEvents, ServerToClientEvents } from '@scorns/shared/realtime';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { OrderActions } from '@/components/admin/order-actions';
import { DeliveryInfo } from '@/components/shop/delivery-info';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { ApiError } from '@/services/admin-catalog';
import { fetchStaffOrders } from '@/services/admin-orders';
import { ringBell } from '@/utils/bell';

const COLUMNS = [
  { key: 'PAID', statuses: ['PAID'] },
  { key: 'PREPARING', statuses: ['PREPARING'] },
  { key: 'READY', statuses: ['READY', 'OUT_FOR_DELIVERY'] },
  { key: 'DONE', statuses: ['PICKED_UP', 'DELIVERED', 'NO_SHOW', 'CANCELLED'] },
] as const;

/** Today's orders as columns. The API pushes changes over a socket; polling is only the fallback. */
export function OrderBoard({ apiOrigin }: { apiOrigin: string }) {
  const t = useTranslations('adminOrders');
  const orderT = useTranslations('order');
  const common = useTranslations('admin');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const queryClient = useQueryClient();
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  soundRef.current = soundOn;
  const [pickup, setPickup] = useState('');
  const [pickupSeen, setPickupSeen] = useState<string | null>(null);

  const orders = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: fetchStaffOrders,
    // The fallback when the socket is down; it also hands out a fresh socket token.
    refetchInterval: 20_000,
    retry: false,
  });
  const token = orders.data?.watchToken ?? null;
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;
  const listening = token !== null;

  useEffect(() => {
    if (!listening) return;
    // Socket.io connects to the API directly; rewrites cannot proxy WebSockets.
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(apiOrigin);
    // Again after every reconnect: the server forgets rooms when the connection drops.
    socket.on('connect', () => {
      if (tokenRef.current) socket.emit('staff:watch', { token: tokenRef.current });
    });
    socket.on('staff:orders-changed', ({ fresh }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      if (fresh && soundRef.current) ringBell();
    });
    return () => {
      socket.close();
    };
  }, [apiOrigin, listening, queryClient]);

  const status = orders.error instanceof ApiError ? orders.error.status : null;
  useEffect(() => {
    if (status === 401) router.replace('/login');
  }, [status, router]);

  if (orders.isPending || status === 401) {
    return <LoadingBlock label={t('loading')} />;
  }
  if (status === 403) return <p className="text-destructive">{t('noAccess')}</p>;
  if (orders.isError) return <p className="text-destructive">{common('error')}</p>;

  const items = orders.data.items;
  const wanted = pickup.trim().toUpperCase();
  const match = pickupSeen ? items.find((order) => order.code === pickupSeen) : undefined;

  const card = (order: StaffOrder) => (
    <li
      key={order.id}
      className="flex flex-col gap-2 rounded-md border bg-card p-3"
      data-testid="order-card"
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/admin/orders/${order.code}`}
          className="font-mono font-semibold text-lg underline-offset-4 hover:underline"
        >
          {order.code}
        </Link>
        <span className="text-muted-foreground text-sm">{order.customerName}</span>
      </div>
      <ul className="text-sm">
        {order.items.map((item) => (
          <li key={item.bakeBatchId}>
            {item.quantity} × {item.productName[locale]}{' '}
            <span className="text-muted-foreground">
              ({formatVnTime(new Date(item.scheduledOutAt))})
            </span>
          </li>
        ))}
      </ul>
      {order.fulfillment === 'DELIVERY' && (
        <Badge variant="secondary" className="self-start">
          {t('delivery')}
        </Badge>
      )}
      <DeliveryInfo
        fulfillment={order.fulfillment}
        requestedAt={order.requestedAt}
        delivery={order.delivery}
      />
      <div className="flex items-center justify-between gap-2">
        <strong>{formatVnd(order.totalVnd)}</strong>
        {['OUT_FOR_DELIVERY', 'DELIVERED', 'PICKED_UP', 'NO_SHOW', 'CANCELLED'].includes(
          order.status,
        ) ? (
          <Badge variant="secondary">{orderT(`status.${order.status}`)}</Badge>
        ) : null}
      </div>
      <OrderActions code={order.code} status={order.status} fulfillment={order.fulfillment} />
    </li>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <Link href="/admin" className="text-muted-foreground underline underline-offset-4">
          {t('back')}
        </Link>
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setPickupSeen(wanted || null);
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            {t('pickupCode')}
            <input
              value={pickup}
              onChange={(event) => {
                setPickup(event.target.value);
                setPickupSeen(null);
              }}
              maxLength={16}
              autoComplete="off"
              className="h-11 w-36 rounded-md border bg-card px-3 font-mono uppercase"
            />
          </label>
          <Button type="submit" variant="outline">
            <Search aria-hidden="true" />
            {t('find')}
          </Button>
        </form>
        <Button
          variant={soundOn ? 'default' : 'outline'}
          onClick={() => {
            setSoundOn((on) => !on);
            // A click is what lets the browser play sound later.
            if (!soundOn) ringBell();
          }}
          aria-pressed={soundOn}
        >
          {soundOn ? t('soundOn') : t('soundOff')}
        </Button>
      </div>

      {pickupSeen && (
        <div role="status" className="rounded-md border bg-card p-3" data-testid="pickup-result">
          {!match && <p>{t('pickupNotFound', { code: pickupSeen })}</p>}
          {match?.status === 'PICKED_UP' && (
            <p className="text-success">{t('pickupDone', { code: match.code })}</p>
          )}
          {match && match.status !== 'READY' && match.status !== 'PICKED_UP' && (
            <p>
              {t('pickupNotReady', {
                code: match.code,
                status: orderT(`status.${match.status}`),
              })}
            </p>
          )}
          {match && match.status === 'READY' && (
            <div className="flex flex-wrap items-center gap-3">
              <span>
                <strong className="font-mono">{match.code}</strong> · {match.customerName} ·{' '}
                {formatVnd(match.totalVnd)}
                {match.fulfillment === 'DELIVERY' && ` · ${t('delivery')}`}
              </span>
              <OrderActions
                code={match.code}
                status={match.status}
                fulfillment={match.fulfillment}
                size="default"
              />
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const inColumn = items.filter((order) =>
            (column.statuses as readonly string[]).includes(order.status),
          );
          return (
            <section
              key={column.key}
              aria-labelledby={`col-${column.key}`}
              className="flex flex-col gap-2"
            >
              <h2 id={`col-${column.key}`} className="text-2xl">
                {t(`column.${column.key}`)}{' '}
                <span className="text-muted-foreground text-base">({inColumn.length})</span>
              </h2>
              <ul className="flex flex-col gap-2" data-testid={`column-${column.key}`}>
                {inColumn.map(card)}
              </ul>
              {inColumn.length === 0 && (
                <p className="text-muted-foreground text-sm">{t('columnEmpty')}</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
