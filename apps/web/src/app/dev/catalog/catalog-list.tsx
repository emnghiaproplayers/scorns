'use client';

import { formatVnd } from '@scorns/domain/money';
import { messages } from '@scorns/i18n';
import { createApiClient } from '@scorns/shared/client';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { useQuery } from '@tanstack/react-query';

const api = createApiClient('/api');
const t = messages[DEFAULT_LOCALE].catalog;

/** Development check for the typed client; the real menu page arrives with plan step 2.2. */
export function CatalogList() {
  const products = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.products.$get({ query: { limit: '50' } });
      if (!response.ok) throw new Error(`Product list failed with ${response.status}`);
      return response.json();
    },
    // Long enough to cover a Render cold start.
    retry: 8,
    retryDelay: 7000,
  });

  if (products.isPending) return <p aria-live="polite">{t.loading}</p>;
  if (products.isError) return <p className="text-destructive">{t.error}</p>;
  if (products.data.items.length === 0) return <p>{t.empty}</p>;

  return (
    <ul className="flex flex-col gap-2">
      {products.data.items.map((product) => (
        <li key={product.id} className="flex justify-between rounded-md border bg-card px-4 py-2">
          <span>{product.name[DEFAULT_LOCALE]}</span>
          <span className="tabular-nums">{formatVnd(product.priceVnd)}</span>
        </li>
      ))}
    </ul>
  );
}
