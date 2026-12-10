import { z } from 'zod';

export const healthSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
  uptimeSeconds: z.number().int().nonnegative(),
  database: z.enum(['up', 'down', 'not_configured']),
});

export type Health = z.infer<typeof healthSchema>;
