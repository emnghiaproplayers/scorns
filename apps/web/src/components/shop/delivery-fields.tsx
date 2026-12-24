'use client';

import { formatVnd } from '@scorns/domain/money';
import type { DeliveryQuote, GeoPoint } from '@scorns/shared/delivery';
import { useQuery } from '@tanstack/react-query';
import { LocateFixed } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { fetchDeliveryArea, fetchWards } from '@/services/delivery';

// The map needs a browser and is heavy: load it only when someone chooses delivery.
const DeliveryMap = dynamic(() => import('@/components/shop/delivery-map'), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-md border bg-card" />,
});

export type AddressDraft = {
  point: GeoPoint | null;
  ward: string;
  street: string;
  contactName: string;
  contactPhone: string;
  note: string;
};

export const emptyAddress: AddressDraft = {
  point: null,
  ward: '',
  street: '',
  contactName: '',
  contactPhone: '',
  note: '',
};

export function DeliveryFields({
  value,
  onChange,
  quote,
  quoting,
}: {
  value: AddressDraft;
  onChange: (value: AddressDraft) => void;
  quote: DeliveryQuote | null;
  quoting: boolean;
}) {
  const t = useTranslations('cart.delivery');
  const [locationFailed, setLocationFailed] = useState(false);
  const area = useQuery({ queryKey: ['delivery-area'], queryFn: fetchDeliveryArea, retry: 1 });
  const wards = useQuery({
    queryKey: ['wards'],
    queryFn: fetchWards,
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  });
  const set = (patch: Partial<AddressDraft>) => onChange({ ...value, ...patch });

  function locate() {
    setLocationFailed(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => set({ point: { lat: coords.latitude, lng: coords.longitude } }),
      () => setLocationFailed(true),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  if (area.isError) return <p role="alert">{t('off')}</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="delivery-ward">{t('ward')}</label>
          {wards.isError ? (
            // The public list is down: let the customer type the ward instead.
            <input
              id="delivery-ward"
              className={fieldClass}
              value={value.ward}
              maxLength={80}
              onChange={(event) => set({ ward: event.target.value })}
            />
          ) : (
            <select
              id="delivery-ward"
              className={fieldClass}
              value={value.ward}
              onChange={(event) => set({ ward: event.target.value })}
            >
              <option value="">{wards.isPending ? t('wardLoading') : t('wardChoose')}</option>
              {wards.data?.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
        <label className="flex flex-col gap-1">
          {t('street')}
          <input
            className={fieldClass}
            value={value.street}
            maxLength={120}
            autoComplete="street-address"
            onChange={(event) => set({ street: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1">
          {t('contactName')}
          <input
            className={fieldClass}
            value={value.contactName}
            maxLength={60}
            autoComplete="name"
            onChange={(event) => set({ contactName: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1">
          {t('contactPhone')}
          <input
            className={fieldClass}
            value={value.contactPhone}
            maxLength={20}
            type="tel"
            autoComplete="tel"
            onChange={(event) => set({ contactPhone: event.target.value })}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        {t('note')}
        <input
          className={fieldClass}
          value={value.note}
          maxLength={200}
          onChange={(event) => set({ note: event.target.value })}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">{t('mapHint')}</p>
        <Button type="button" size="sm" variant="outline" onClick={locate}>
          <LocateFixed aria-hidden="true" />
          {t('useMyLocation')}
        </Button>
      </div>
      {locationFailed && <p className="text-destructive text-sm">{t('locationFailed')}</p>}
      {area.data && (
        <DeliveryMap area={area.data} point={value.point} onPick={(point) => set({ point })} />
      )}
      <p role="status" data-testid="delivery-quote">
        {!value.point && t('pickPoint')}
        {value.point && quoting && t('quoting')}
        {value.point && !quoting && quote?.feeVnd != null && (
          <span className="text-success">
            {t('fee', { km: quote.distanceKm, fee: formatVnd(quote.feeVnd) })}
          </span>
        )}
        {value.point && !quoting && quote && !quote.deliverable && (
          <span className="text-destructive">
            {t('tooFar', { km: quote.distanceKm, max: quote.maxKm })}
          </span>
        )}
      </p>
    </div>
  );
}
