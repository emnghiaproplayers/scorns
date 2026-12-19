'use client';

import { formatVnd } from '@scorns/domain/money';
import { MAX_PER_BATCH } from '@scorns/domain/order';
import { formatVnTime } from '@scorns/domain/time';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { GuestCheckout } from '@/components/shop/guest-checkout';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/admin-catalog';
import { clearCart, setCartQuantity, useCart } from '@/services/cart';
import { createOrder } from '@/services/orders';

const errorKey: Record<string, string> = {
  SOLD_OUT: 'soldOut',
  RESERVE_NOT_OPEN: 'notOpen',
  BATCH_CLOSED: 'closed',
  NOT_FOUND: 'closed',
  LIMIT_EXCEEDED: 'limit',
  BUSY: 'busy',
};

export function CartView({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('cart');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const lines = useCart();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const total = lines.reduce((sum, line) => sum + line.unitPriceVnd * line.quantity, 0);

  const hold = useMutation({
    mutationFn: () =>
      createOrder({
        items: lines.map((line) => ({ bakeBatchId: line.bakeBatchId, quantity: line.quantity })),
      }),
    onSuccess: (order) => {
      clearCart();
      router.push(`/orders/${order.id}`);
    },
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 401) {
        // Not signed in: ask for a name and phone right here, then place the order.
        if (phoneEnabled) setAsking(true);
        else router.push('/login');
        return;
      }
      const code = failure instanceof ApiError ? failure.code : '';
      const key = errorKey[code] ?? 'failed';
      setError(t(`error.${key}`, { max: MAX_PER_BATCH }));
    },
  });

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted-foreground">{t('empty')}</p>
        <Button asChild>
          <Link href="/menu">{t('browse')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3" data-testid="cart-lines">
        {lines.map((line) => (
          <li
            key={line.bakeBatchId}
            className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">{line.productName[locale]}</p>
              <p className="text-muted-foreground text-sm">
                {t('batchAt', { time: formatVnTime(new Date(line.scheduledOutAt)) })} ·{' '}
                {formatVnd(line.unitPriceVnd)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={t('less')}
                onClick={() => setCartQuantity(line.bakeBatchId, line.quantity - 1)}
              >
                −
              </Button>
              <span className="w-6 text-center tabular-nums" aria-live="polite">
                {line.quantity}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={t('more')}
                disabled={line.quantity >= MAX_PER_BATCH}
                onClick={() => setCartQuantity(line.bakeBatchId, line.quantity + 1)}
              >
                +
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setCartQuantity(line.bakeBatchId, 0)}
            >
              {t('remove')}
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-xl">
        {t('total')}: <strong>{formatVnd(total)}</strong>
      </p>
      <p className="text-muted-foreground text-sm">{t('note', { max: MAX_PER_BATCH })}</p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {asking && (
        <GuestCheckout
          onClose={() => setAsking(false)}
          onSignedIn={() => {
            setAsking(false);
            hold.mutate();
          }}
        />
      )}
      <div>
        <Button type="button" disabled={hold.isPending} onClick={() => hold.mutate()}>
          {hold.isPending ? t('holding') : t('hold')}
        </Button>
      </div>
    </div>
  );
}
