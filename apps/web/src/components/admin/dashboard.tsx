'use client';

import { grossMargin, isLowMargin, MARGIN_WARNING_PERCENT } from '@scorns/domain/costing';
import { formatVnd } from '@scorns/domain/money';
import { formatVnTime } from '@scorns/domain/time';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchCosting, fetchDashboard } from '@/services/back-office';

const STATUSES = ['PAID', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DONE'] as const;
const card = 'rounded-xl border bg-card p-4 shadow-soft';

/** Today at a glance. The numbers are read again every 30 seconds. */
export function Dashboard() {
  const t = useTranslations('dashboard');
  const orderT = useTranslations('order');
  const bakesT = useTranslations('adminBakes');
  const locale = useLocale() as 'vi' | 'en';
  const today = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: fetchDashboard,
    refetchInterval: 30_000,
    retry: false,
  });

  const costing = useQuery({ queryKey: ['admin', 'costing'], queryFn: fetchCosting, retry: false });
  const thin = (costing.data?.items ?? []).filter((item) =>
    isLowMargin(grossMargin(item.priceVnd, item.unitCostVnd), MARGIN_WARNING_PERCENT),
  ).length;

  if (today.isPending) return <LoadingBlock label={t('loading')} />;
  if (today.isError) return <p className="text-destructive">{t('failed')}</p>;
  const { revenueVnd, orders, baking, ovens, delivering, waitingShipper } = today.data;
  const count = STATUSES.reduce((sum, status) => sum + orders[status], 0);
  const most = Math.max(1, ...STATUSES.map((status) => orders[status]));
  const next = ovens[0];

  const figures = [
    ['revenue', formatVnd(revenueVnd), t('revenueNote')],
    ['orders', count, t('ordersNote', { paid: orders.PAID, ready: orders.READY })],
    [
      'baking',
      baking,
      next ? t('nextOut', { time: formatVnTime(new Date(next.scheduledOutAt)) }) : t('noOven'),
    ],
    ['delivering', delivering, t('waitingShipper', { count: waitingShipper })],
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {figures.map(([key, value, note]) => (
          <li key={key} className={card} data-testid={`figure-${key}`}>
            <p className="text-muted-foreground text-sm">{t(`figure.${key}`)}</p>
            <p className="font-heading text-3xl tabular-nums">{value}</p>
            <p className="text-muted-foreground text-xs">{note}</p>
          </li>
        ))}
      </ul>
      {thin > 0 && (
        <p className={`${card} text-destructive`}>
          {t('lowMargin', { count: thin, threshold: MARGIN_WARNING_PERCENT })}{' '}
          <Link href="/admin/costing" className="underline">
            {t('seeCosting')}
          </Link>
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="by-status">
          <h2 id="by-status" className="text-2xl">
            {t('byStatus')}
          </h2>
          {STATUSES.map((status) => (
            <div
              key={status}
              className="grid grid-cols-[8rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm"
            >
              <span>{status === 'DONE' ? t('done') : orderT(`status.${status}`)}</span>
              <span aria-hidden="true">
                <span
                  className="block h-3 rounded-full bg-primary"
                  style={{ width: `${(orders[status] / most) * 100}%` }}
                />
              </span>
              <strong className="text-right tabular-nums">{orders[status]}</strong>
            </div>
          ))}
        </section>
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="ovens">
          <h2 id="ovens" className="text-2xl">
            {t('ovens')}
          </h2>
          {ovens.length === 0 ? (
            <p className="text-muted-foreground">{t('noOven')}</p>
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableHeader>{t('head.time')}</TableHeader>
                  <TableHeader>{t('head.product')}</TableHeader>
                  <TableHeader>{t('head.state')}</TableHeader>
                  <TableHeader className="text-right">{t('head.left')}</TableHeader>
                </tr>
              </TableHead>
              <tbody>
                {ovens.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell className="tabular-nums">
                      {formatVnTime(new Date(batch.scheduledOutAt))}
                    </TableCell>
                    <TableCell>{batch.productName[locale]}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{bakesT(`status.${batch.status}`)}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {batch.available}/{batch.quantity}
                    </TableCell>
                  </TableRow>
                ))}
              </tbody>
            </Table>
          )}
        </section>
      </div>
    </div>
  );
}
