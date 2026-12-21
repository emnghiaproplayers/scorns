import { quoteDelivery } from '@scorns/domain/delivery';
import type { ApiSources } from '@scorns/shared/api';
import { deliveryQuoteSchema } from '@scorns/shared/delivery';
import type { DeliveryRepository } from '../repositories/delivery-repository';
import { AppError } from '../utils/errors';

/** Prices delivery for an address. The fee is always worked out here, never taken from the browser. */
export function createDeliveryService(
  repository: DeliveryRepository,
): NonNullable<ApiSources['delivery']> {
  return {
    async quote(point) {
      const shop = await repository.shopAndZones();
      if (!shop || shop.lat === null || shop.lng === null || shop.zones.length === 0) {
        throw new AppError('DELIVERY_OFF', 503, 'Delivery is not set up yet');
      }
      const quote = quoteDelivery({ lat: shop.lat, lng: shop.lng }, point, shop.zones);
      return deliveryQuoteSchema.parse({
        ...quote,
        maxKm: Math.max(...shop.zones.map((zone) => zone.toKm)),
      });
    },
  };
}
