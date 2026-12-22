import { formatVnTime } from '@scorns/domain/time';
import type { Order } from '@scorns/shared/orders';
import { useTranslations } from 'next-intl';

/** When it is wanted and, for a delivery, where it goes. Shown to the customer and at the counter. */
export function DeliveryInfo({
  fulfillment,
  requestedAt,
  delivery,
}: Pick<Order, 'fulfillment' | 'requestedAt' | 'delivery'>) {
  const t = useTranslations('order');
  if (!requestedAt && !delivery) return null;
  return (
    <div className="flex flex-col gap-1" data-testid="delivery-info">
      {requestedAt && (
        <p className="font-medium">
          {t(fulfillment === 'DELIVERY' ? 'requestedDelivery' : 'requestedPickup', {
            time: formatVnTime(new Date(requestedAt)),
          })}
        </p>
      )}
      {delivery && (
        <>
          <p>
            {t('deliverTo')}: <strong>{delivery.addressText}</strong>
          </p>
          <p>
            {delivery.contactName} ·{' '}
            <a href={`tel:${delivery.contactPhone}`} className="underline underline-offset-4">
              {delivery.contactPhone}
            </a>
          </p>
          {delivery.note && (
            <p className="text-muted-foreground text-sm">
              {t('noteLabel')}: {delivery.note}
            </p>
          )}
        </>
      )}
    </div>
  );
}
