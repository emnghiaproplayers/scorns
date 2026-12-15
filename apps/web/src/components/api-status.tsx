'use client';

import { healthSchema } from '@scorns/shared/health';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

/** Calls the API through the /api proxy. Retries long enough to cover a Render cold start. */
export function ApiStatus() {
  const t = useTranslations('health');
  const health = useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await fetch('/api/health');
      if (!response.ok) throw new Error(`Health check failed with ${response.status}`);
      return healthSchema.parse(await response.json());
    },
    retry: 8,
    retryDelay: 7000,
  });

  const label = health.isPending ? 'checking' : health.isError ? 'unreachable' : 'ok';

  return (
    <p
      data-testid="api-status"
      aria-live="polite"
      className={cn(
        'rounded-md border bg-card px-4 py-2',
        health.isError
          ? 'text-destructive'
          : health.isPending
            ? 'text-muted-foreground'
            : 'text-success',
      )}
    >
      {t(label)}
    </p>
  );
}
