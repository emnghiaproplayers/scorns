import { formatVnTime } from '@scorns/domain/time';
import type { DeliveryJob } from '@scorns/shared/shipping';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

/** What is in the bag and where it goes; shared by the counter and the shipper. */
export function DeliverySummary({ job }: { job: DeliveryJob }) {
  const t = useTranslations('delivery');
  const orderT = useTranslations('order');
  const locale = useLocale() as 'vi' | 'en';

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-mono text-lg">{job.code}</strong>
        <Badge variant="secondary">{t(`status.${job.status}`)}</Badge>
        <Badge variant="secondary">
          {job.orderStatus === 'READY'
            ? orderT('readyDelivery')
            : orderT(`status.${job.orderStatus}`)}
        </Badge>
      </div>
      <p className="font-medium">{job.addressText}</p>
      <p className="text-sm">
        {job.contactName} · {job.contactPhone} · {t('km', { km: job.distanceKm })}
      </p>
      <p className="text-sm">
        {job.items.map((item) => `${item.quantity} × ${item.productName[locale]}`).join(', ')}
      </p>
      <p className="text-muted-foreground text-sm">
        {job.requestedAt
          ? orderT('requestedDelivery', { time: formatVnTime(new Date(job.requestedAt)) })
          : t('readyAt', { time: formatVnTime(new Date(job.readyAt)) })}
      </p>
      {job.note && (
        <p className="text-muted-foreground text-sm">
          {orderT('noteLabel')}: {job.note}
        </p>
      )}
      {job.deliveredNote && (
        <p className="text-muted-foreground text-sm">
          {t('deliveredNote')}: {job.deliveredNote}
        </p>
      )}
    </div>
  );
}
