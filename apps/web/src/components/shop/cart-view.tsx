'use client';

import { formatVnd } from '@scorns/domain/money';
import { HOLD_MINUTES, MAX_PER_BATCH, orderTotals } from '@scorns/domain/order';
import { formatVnTime, fromVnLocal, isRequestedTimeAllowed, vnDateKey } from '@scorns/domain/time';
import type { OrderInput } from '@scorns/shared/orders';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Croissant, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { CartLines } from '@/components/shop/cart-lines';
import { type AddressDraft, DeliveryFields, emptyAddress } from '@/components/shop/delivery-fields';
import { GuestCheckout } from '@/components/shop/guest-checkout';
import { VoucherSelect } from '@/components/shop/voucher-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { ApiError } from '@/services/admin-catalog';
import { clearCart, useCart } from '@/services/cart';
import { fetchDeliveryQuote } from '@/services/delivery';
import { createOrder, fetchMyVouchers } from '@/services/orders';
import { fetchStoreInBrowser } from '@/services/store';
import { formatDay } from '@/utils/format-date';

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
  VOUCHER_UNAVAILABLE: 'voucher',
};

export function CartView({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('cart');
  const locale = useLocale() as 'vi' | 'en';
  const router = useRouter();
  const lines = useCart();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [address, setAddress] = useState<AddressDraft>(emptyAddress);
  const [time, setTime] = useState('');
  const quote = useQuery({
    queryKey: ['delivery-quote', address.point?.lat, address.point?.lng],
    queryFn: () => fetchDeliveryQuote(address.point ?? { lat: 0, lng: 0 }),
    enabled: delivering && address.point !== null,
  });
  const fee = delivering ? (quote.data?.feeVnd ?? null) : null;
  const queryClient = useQueryClient();
  const [voucherCode, setVoucherCode] = useState('');
  const store = useQuery({ queryKey: ['store'], queryFn: fetchStoreInBrowser });
  const vouchers = useQuery({ queryKey: ['vouchers'], queryFn: fetchMyVouchers, retry: 1 });
  // Only a voucher that is still in the list counts: one used in another tab drops out by itself.
  const voucher = vouchers.data?.find((item) => item.code === voucherCode);
  // The same sum the server does, so the preview matches the order.
  const money = orderTotals(lines, fee ?? 0, voucher?.valueVnd ?? 0);
  const lastOut = new Date(
    Math.max(0, ...lines.map((line) => new Date(line.scheduledOutAt).getTime())),
  );

  /** What is still missing, or the order to send. */
  function orderToSend(): { problem: string } | { input: OrderInput } {
    const input: OrderInput = {
      items: lines.map((line) => ({ bakeBatchId: line.bakeBatchId, quantity: line.quantity })),
    };
    if (voucher) input.voucherCode = voucher.code;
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
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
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
      if (code === 'VOUCHER_UNAVAILABLE') {
        queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      }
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
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(19rem,2fr)]">
      <div className="flex flex-col gap-4">
        <CartLines lines={lines} />
        <p className="text-muted-foreground text-sm">
          {t('note', { max: MAX_PER_BATCH, minutes: store.data?.holdMinutes ?? HOLD_MINUTES })}
        </p>
        {delivering && (
          // The address and the map need the room of the wide column.
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-soft">
            <DeliveryFields
              value={address}
              onChange={setAddress}
              quote={quote.data ?? null}
              quoting={quote.isFetching}
            />
          </div>
        )}
      </div>

      <section
        aria-labelledby="checkout"
        className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-soft lg:sticky lg:top-20"
      >
        <h2 id="checkout" className="text-2xl">
          {t('checkout')}
        </h2>
        <fieldset className="flex flex-col">
          <legend className="font-medium">{t('receive')}</legend>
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
        </fieldset>
        <div className="flex flex-col gap-1">
          <label htmlFor="cart-time">{t(delivering ? 'timeDelivery' : 'timePickup')}</label>
          <Input
            id="cart-time"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
          <span className="text-muted-foreground text-sm">
            {t(delivering ? 'timeHintDelivery' : 'timeHintPickup', {
              time: formatVnTime(lastOut),
              date: formatDay(lastOut, locale),
            })}
          </span>
        </div>
        <VoucherSelect
          vouchers={vouchers.data ?? null}
          value={voucher?.code ?? ''}
          onChange={setVoucherCode}
        />
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t pt-3 tabular-nums">
          <dt className="text-muted-foreground">{t('total')}</dt>
          <dd className="text-right">{formatVnd(money.subtotalVnd)}</dd>
          {delivering && (
            <>
              <dt className="text-muted-foreground">{t('shipping')}</dt>
              <dd className="text-right">{fee === null ? '—' : formatVnd(fee)}</dd>
            </>
          )}
          {voucher && (
            <>
              <dt className="text-muted-foreground">{t('discount')}</dt>
              <dd className="text-right text-success" data-testid="cart-discount">
                −{formatVnd(money.discountVnd)}
              </dd>
            </>
          )}
          <dt className="text-xl">{t('grandTotal')}</dt>
          <dd className="text-right font-semibold text-xl" data-testid="cart-total">
            {formatVnd(money.totalVnd)}
          </dd>
        </dl>
        {voucher && money.totalVnd === 0 && (
          <p className="text-muted-foreground text-sm">{t('voucher.covers')}</p>
        )}
        {voucher && voucher.valueVnd > money.discountVnd && (
          <p className="text-muted-foreground text-sm">
            {t('voucher.rest', { value: formatVnd(voucher.valueVnd - money.discountVnd) })}
          </p>
        )}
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
              queryClient.invalidateQueries({ queryKey: ['vouchers'] });
              submit();
            }}
          />
        )}
        <Button type="button" disabled={hold.isPending} onClick={submit}>
          <ShoppingBag aria-hidden="true" />
          {hold.isPending ? t('holding') : t('hold')}
        </Button>
      </section>
    </div>
  );
}
