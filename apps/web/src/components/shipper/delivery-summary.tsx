import { formatVnTime } from '@scorns/domain/time';
import type { DeliveryJob } from '@scorns/shared/shipping';
import { Clock, MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

/** The order's code and where it stands. */
export function DeliveryState({ job }: { job: DeliveryJob }) {
  const t = useTranslations('delivery');
  const orderT = useTranslations('order');

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <strong className="mr-1 font-mono text-lg">{job.code}</strong>
      <Badge variant="secondary">{t(`status.${job.status}`)}</Badge>
      <Badge variant="outline">
        {job.orderStatus === 'READY'
          ? orderT('readyDelivery')
          : orderT(`status.${job.orderStatus}`)}
      </Badge>
    </div>
  );
}

/** What is in the bag, who it is for and where it goes. */
export function DeliveryBody({ job }: { job: DeliveryJob }) {
  const t = useTranslations('delivery');
  const orderT = useTranslations('order');
  const locale = useLocale() as 'vi' | 'en';

  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex gap-1.5 font-semibold">
        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {job.addressText}
      </p>
      <p>
        {job.contactName} · {job.contactPhone} · {t('km', { km: job.distanceKm })}
      </p>
      <p>{job.items.map((item) => `${item.quantity} × ${item.productName[locale]}`).join(', ')}</p>
      <p className="flex gap-1.5 text-muted-foreground">
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {job.requestedAt
          ? orderT('requestedDelivery', { time: formatVnTime(new Date(job.requestedAt)) })
          : t('readyAt', { time: formatVnTime(new Date(job.readyAt)) })}
      </p>
      {job.note && (
        <p className="text-muted-foreground">
          {orderT('noteLabel')}: {job.note}
        </p>
      )}
      {job.deliveredNote && (
        <p className="text-muted-foreground">
          {t('deliveredNote')}: {job.deliveredNote}
        </p>
      )}
    </div>
  );
}

/** One delivery as a card, for the shipper's phone. */
export function DeliverySummary({ job }: { job: DeliveryJob }) {
  return (
    <div className="flex flex-col gap-2">
      <DeliveryState job={job} />
      <DeliveryBody job={job} />
    </div>
  );
}
