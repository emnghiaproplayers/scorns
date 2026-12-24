'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, Navigation, PackageCheck, Phone } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { DeliverySummary } from '@/components/shipper/delivery-summary';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { actOnDelivery, fetchMyDeliveries, fetchMyDelivery } from '@/services/shipping';
import { useStaffSignal } from '@/services/staff-signal';

const KEY = 'my-deliveries';
const fetchToken = async () => (await fetchMyDeliveries()).watchToken;

/** One delivery on the shipper's phone: call, navigate, then "picked up" and "delivered". */
export function DeliveryDetail({ code, apiOrigin }: { code: string; apiOrigin: string }) {
  const t = useTranslations('delivery');
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const job = useQuery({
    queryKey: [KEY, code],
    queryFn: () => fetchMyDelivery(code),
    refetchInterval: 15_000,
    retry: false,
  });
  // The socket token comes with the list.
  const token = useQuery({ queryKey: [KEY, 'token'], queryFn: fetchToken, retry: false });
  useStaffSignal(apiOrigin, token.data ?? null, KEY);
  const step = useMutation({
    mutationFn: (action: 'PICK_UP' | 'DELIVER') =>
      actOnDelivery(code, { action, note: note.trim() || undefined }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });

  if (job.isPending) return <LoadingBlock label={t('loading')} />;
  if (job.isError) return <p role="alert">{t('notFound')}</p>;
  const data = job.data;
  // Coordinates from the pin are more exact than the typed address.
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/shipper" className="text-muted-foreground underline underline-offset-4">
        {t('backToList')}
      </Link>
      <div className="rounded-md border bg-card p-3">
        <DeliverySummary job={data} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button asChild variant="outline">
          <a href={`tel:${data.contactPhone}`}>
            <Phone aria-hidden="true" />
            {t('call')}
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={directions} target="_blank" rel="noreferrer">
            <Navigation aria-hidden="true" />
            {t('openMaps')}
          </a>
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">{t('prepaid')}</p>

      {data.status === 'ASSIGNED' && (
        <>
          {data.orderStatus !== 'READY' && <p role="status">{t('notReady')}</p>}
          <Button
            disabled={data.orderStatus !== 'READY' || step.isPending}
            onClick={() => step.mutate('PICK_UP')}
          >
            <PackageCheck aria-hidden="true" />
            {t('pickUp')}
          </Button>
        </>
      )}
      {data.status === 'ON_THE_WAY' && data.orderStatus === 'OUT_FOR_DELIVERY' && (
        <>
          <label className="flex flex-col gap-1">
            {t('noteOptional')}
            <input
              className="h-11 w-full rounded-md border bg-card px-3"
              value={note}
              maxLength={200}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <Button disabled={step.isPending} onClick={() => step.mutate('DELIVER')}>
            <CheckCheck aria-hidden="true" />
            {t('deliver')}
          </Button>
        </>
      )}
      {step.isError && (
        <p role="alert" className="text-destructive">
          {t('stepFailed')}
        </p>
      )}
    </div>
  );
}
