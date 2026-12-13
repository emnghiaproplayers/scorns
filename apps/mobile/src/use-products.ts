import { createApiClient } from '@scorns/shared/client';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { useQuery } from '@tanstack/react-query';

const api = createApiClient(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000');

/** Product names and prices from the typed client. No screen uses it yet (mobile phase). */
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.products.$get({ query: {} });
      if (!response.ok) throw new Error(`Product list failed with ${response.status}`);
      const { items } = await response.json();
      return items.map((product) => ({
        id: product.id,
        name: product.name[DEFAULT_LOCALE],
        priceVnd: product.priceVnd,
      }));
    },
  });
}
