import { type Health, healthSchema } from '@scorns/shared/health';
import { useQuery } from '@tanstack/react-query';

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: async (): Promise<Health> => {
      const response = await fetch(`${apiUrl}/health`);
      if (!response.ok) throw new Error(`Health check failed with ${response.status}`);
      return healthSchema.parse(await response.json());
    },
    // Long enough to cover a Render cold start.
    retry: 8,
    retryDelay: 7000,
  });
}
