'use client';

import { formatVnd } from '@scorns/domain/money';
import { MAX_PER_BATCH } from '@scorns/domain/order';
import { formatVnTime, fromVnLocal, isRequestedTimeAllowed, vnDateKey } from '@scorns/domain/time';
import type { OrderInput } from '@scorns/shared/orders';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Croissant, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { type AddressDraft, DeliveryFields, emptyAddress } from '@/components/shop/delivery-fields';
import { GuestCheckout } from '@/components/shop/guest-checkout';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/admin-catalog';
import { clearCart, setCartQuantity, useCart } from '@/services/cart';
import { fetchDeliveryQuote } from '@/services/delivery';
import { createOrder } from '@/services/orders';

const errorKey: Record<string, string> = {
  SOLD_OUT: 'soldOut',
  RESERVE_NOT_OPEN: 'notOpen',
  BATCH_CLOSED: 'closed',
  NOT_FOUND: 'closed',
  LIMIT_EXCEEDED: 'limit',
  BUSY: 'busy',
  OUT_OF_RANGE: 'outOfRange',
  INVALID_PHONE: 'phone',
  BAD_TIME: 'time',
  DELIVERY_OFF: 'deliveryOff',
};

export function CartView({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('cart');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const lines = useCart();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const subtotal = lines.reduce((sum, line) => sum + line.unitPriceVnd * line.quantity, 0);
  const [delivering, setDelivering] = useState(false);
  const [address, setAddress] = useState<AddressDraft>(emptyAddress);
  const [time, setTime] = useState('');
  const quote = useQuery({
    queryKey: ['delivery-quote', address.point?.lat, address.point?.lng],
    queryFn: () => fetchDeliveryQuote(address.point ?? { lat: 0, lng: 0 }),
    enabled: delivering && address.point !== null,
  });
  const fee = delivering ? (quote.data?.feeVnd ?? null) : null;
  const lastOut = new Date(
    Math.max(0, ...lines.map((line) => new Date(line.scheduledOutAt).getTime())),
  );

  /** What is still missing, or the order to send. */
  function orderToSend(): { problem: string } | { input: OrderInput } {
    const input: OrderInput = {
      items: lines.map((line) => ({ bakeBatchId: line.bakeBatchId, quantity: line.quantity })),
    };
    if (time) {
      const requested = fromVnLocal(vnDateKey(lastOut), time);
      if (!requested || !isRequestedTimeAllowed(requested, lastOut, new Date())) {
        return { problem: 'time' };
      }
      input.requestedAt = requested.toISOString();
    }
    if (delivering) {
      const { point, ward, street, contactName, contactPhone, note } = address;
      const filled =
        ward.trim().length >= 2 &&
        street.trim().length >= 3 &&
        contactName.trim().length > 0 &&
        contactPhone.trim().length >= 8;
      if (!filled) return { problem: 'address' };
      if (!point) return { problem: 'point' };
      if (quote.data && !quote.data.deliverable) return { problem: 'outOfRange' };
      input.delivery = { ...point, ward, street, contactName, contactPhone, note };
    }
    return { input };
  }

  function submit() {
    setError(null);
    const next = orderToSend();
    if ('problem' in next) setError(t(`error.${next.problem}`, { max: MAX_PER_BATCH }));
    else hold.mutate(next.input);
  }

  const hold = useMutation({
    mutationFn: createOrder,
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
          <Link href="/menu">
            <Croissant aria-hidden="true" />
            {t('browse')}
          </Link>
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
                <Minus aria-hidden="true" />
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
                <Plus aria-hidden="true" />
              </Button>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={t('remove')}
              title={t('remove')}
              onClick={() => setCartQuantity(line.bakeBatchId, 0)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <fieldset className="flex flex-col gap-3 rounded-md border bg-card p-3">
        <legend className="px-1 font-medium">{t('receive')}</legend>
        <div className="flex flex-wrap gap-4">
          {[false, true].map((choice) => (
            <label key={String(choice)} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="fulfillment"
                checked={delivering === choice}
                onChange={() => setDelivering(choice)}
              />
              {t(choice ? 'byDelivery' : 'byPickup')}
            </label>
          ))}
        </div>
        {delivering && (
          <DeliveryFields
            value={address}
            onChange={setAddress}
            quote={quote.data ?? null}
            quoting={quote.isFetching}
          />
        )}
        <label className="flex flex-col gap-1">
          {t(delivering ? 'timeDelivery' : 'timePickup')}
          <input
            type="time"
            className="h-11 w-40 rounded-md border bg-card px-3"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
          <span className="text-muted-foreground text-sm">
            {t(delivering ? 'timeHintDelivery' : 'timeHintPickup', {
              time: formatVnTime(lastOut),
              date: vnDateKey(lastOut),
            })}
          </span>
        </label>
      </fieldset>
      <dl className="grid grid-cols-[auto_auto] justify-start gap-x-6 gap-y-1">
        <dt className="text-muted-foreground">{t('total')}</dt>
        <dd>{formatVnd(subtotal)}</dd>
        {delivering && (
          <>
            <dt className="text-muted-foreground">{t('shipping')}</dt>
            <dd>{fee === null ? '—' : formatVnd(fee)}</dd>
          </>
        )}
        <dt className="text-xl">{t('grandTotal')}</dt>
        <dd className="font-semibold text-xl" data-testid="cart-total">
          {formatVnd(subtotal + (fee ?? 0))}
        </dd>
      </dl>
      <p className="text-muted-foreground text-sm">{t('note', { max: MAX_PER_BATCH })}</p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {asking && (
        <GuestCheckout
          initialName={address.contactName}
          onClose={() => setAsking(false)}
          onSignedIn={() => {
            setAsking(false);
            submit();
          }}
        />
      )}
      <div>
        <Button type="button" disabled={hold.isPending} onClick={submit}>
          <ShoppingBag aria-hidden="true" />
          {hold.isPending ? t('holding') : t('hold')}
        </Button>
      </div>
    </div>
  );
}
