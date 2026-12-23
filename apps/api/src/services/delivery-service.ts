import { quoteDelivery } from '@scorns/domain/delivery';
import type { ApiSources } from '@scorns/shared/api';
import { deliveryAreaSchema, deliveryQuoteSchema } from '@scorns/shared/delivery';
import type { DeliveryRepository } from '../repositories/delivery-repository';
import { AppError } from '../utils/errors';

/** Prices delivery for an address. The fee is always worked out here, never taken from the browser. */
export function createDeliveryService(
  repository: DeliveryRepository,
): NonNullable<ApiSources['delivery']> {
  const area = async () => {
    const shop = await repository.shopAndZones();
    if (!shop || shop.lat === null || shop.lng === null || shop.zones.length === 0) {
      throw new AppError('DELIVERY_OFF', 503, 'Delivery is not set up yet');
    }
    return { shop: { lat: shop.lat, lng: shop.lng }, zones: shop.zones };
  };
  return {
    area: async () => deliveryAreaSchema.parse(await area()),
    async quote(point) {
      const { shop, zones } = await area();
      const quote = quoteDelivery(shop, point, zones);
      return deliveryQuoteSchema.parse({
        ...quote,
        maxKm: Math.max(...zones.map((zone) => zone.toKm)),
      });
    },
  };
}
