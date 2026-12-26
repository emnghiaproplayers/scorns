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
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { OrderActions } from '@/components/admin/order-actions';
import { DeliveryInfo } from '@/components/shop/delivery-info';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePaged } from '@/hooks/use-paged';
import { ApiError } from '@/services/admin-catalog';
import { fetchStaffOrders } from '@/services/admin-orders';
import { ringBell } from '@/utils/bell';

const COLUMNS = [
  { key: 'PAID', statuses: ['PAID'] },
  { key: 'PREPARING', statuses: ['PREPARING'] },
  { key: 'READY', statuses: ['READY', 'OUT_FOR_DELIVERY'] },
  { key: 'DONE', statuses: ['PICKED_UP', 'DELIVERED', 'NO_SHOW', 'CANCELLED'] },
] as const;

/** Statuses the table's own title does not already say. */
const SHOW_STATUS = ['OUT_FOR_DELIVERY', 'DELIVERED', 'PICKED_UP', 'NO_SHOW', 'CANCELLED'];

/** One of the four tables; each turns its own pages. */
function Column({
  name,
  orders,
  row,
}: {
  name: (typeof COLUMNS)[number]['key'];
  orders: StaffOrder[];
  row: (order: StaffOrder) => ReactNode;
}) {
  const t = useTranslations('adminOrders');
  const paged = usePaged(orders, 10);
  return (
    <section aria-labelledby={`col-${name}`} className="flex flex-col gap-2 print:hidden">
      <h2 id={`col-${name}`} className="flex items-center gap-2 text-xl">
        {t(`column.${name}`)}
        <span className="rounded-full bg-secondary px-2.5 font-body font-semibold text-secondary-foreground text-sm">
          {orders.length}
        </span>
      </h2>
      <Table className="table-fixed max-md:block">
        <TableHead className="max-md:hidden">
          <tr>
            <TableHeader className="w-[20%]">{t('head.order')}</TableHeader>
            <TableHeader>{t('head.items')}</TableHeader>
            <TableHeader className="w-28 text-right">{t('head.total')}</TableHeader>
            <TableHeader className="w-[30%]">{t('head.actions')}</TableHeader>
          </tr>
        </TableHead>
        <tbody className="max-md:block" data-testid={`column-${name}`}>
          {paged.shown.map(row)}
          {orders.length === 0 && (
            <tr className="max-md:block">
              <td colSpan={4} className="px-3 py-4 text-center text-muted-foreground max-md:block">
                {t('columnEmpty')}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pager {...paged} />
    </section>
  );
}

/** Today's orders as four tables. The API pushes changes over a socket; polling is only the fallback. */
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

  const row = (order: StaffOrder) => (
    <TableRow key={order.id} className="max-md:block max-md:py-2" data-testid="order-card">
      <TableCell className="align-top max-md:block max-md:py-1">
        <Link
          href={`/admin/orders/${order.code}`}
          className="font-mono font-semibold text-base underline-offset-4 hover:underline"
        >
          {order.code}
        </Link>
        <p className="text-muted-foreground">{order.customerName}</p>
        {(order.fulfillment === 'DELIVERY' || SHOW_STATUS.includes(order.status)) && (
          <div className="mt-1 flex flex-wrap gap-1">
            {order.fulfillment === 'DELIVERY' && <Badge variant="secondary">{t('delivery')}</Badge>}
            {SHOW_STATUS.includes(order.status) && (
              <Badge variant="secondary">{orderT(`status.${order.status}`)}</Badge>
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="align-top max-md:block max-md:py-1">
        <ul>
          {order.items.map((item) => (
            <li key={item.bakeBatchId}>
              {item.quantity} × {item.productName[locale]}{' '}
              <span className="text-muted-foreground">
                ({formatVnTime(new Date(item.scheduledOutAt))})
              </span>
            </li>
          ))}
        </ul>
        <DeliveryInfo
          compact
          fulfillment={order.fulfillment}
          requestedAt={order.requestedAt}
          delivery={order.delivery}
        />
      </TableCell>
      <TableCell className="whitespace-nowrap text-right align-top font-semibold max-md:block max-md:py-1 max-md:text-left">
        {formatVnd(order.totalVnd)}
      </TableCell>
      <TableCell className="align-top max-md:block max-md:py-1">
        <OrderActions code={order.code} status={order.status} fulfillment={order.fulfillment} />
      </TableCell>
    </TableRow>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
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

      {COLUMNS.map((column) => (
        <Column
          key={column.key}
          name={column.key}
          orders={items.filter((order) =>
            (column.statuses as readonly string[]).includes(order.status),
          )}
          row={row}
        />
      ))}
    </div>
  );
}
