// What the admin may change about the shop, and what visitors may read of it.
import { z } from 'zod';

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const HOLD_MINUTES_RANGE = { min: 5, max: 30 } as const;
export const GRACE_MINUTES_RANGE = { min: 0, max: 120 } as const;

export const storeSettingsSchema = z.object({
  openingHours: z
    .object({ open: clockTime, close: clockTime })
    .refine((hours) => hours.open < hours.close, { message: 'Open before closing' }),
  holdMinutes: z.number().int().min(HOLD_MINUTES_RANGE.min).max(HOLD_MINUTES_RANGE.max),
  pickupGraceMinutes: z.number().int().min(GRACE_MINUTES_RANGE.min).max(GRACE_MINUTES_RANGE.max),
});
export type StoreSettings = z.infer<typeof storeSettingsSchema>;
