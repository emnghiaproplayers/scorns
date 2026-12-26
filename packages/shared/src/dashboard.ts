// The admin's view of today.
import { z } from 'zod';
import { batchStatusSchema } from './bakes';
import { localizedTextSchema } from './catalog';

const count = z.number().int().min(0);

export const dashboardSchema = z.object({
  /** Money that really arrived today; what vouchers paid is not in it. */
  revenueVnd: count,
  /** Orders still to deal with, and those finished today. */
  orders: z.object({
    PAID: count,
    PREPARING: count,
    READY: count,
    OUT_FOR_DELIVERY: count,
    DONE: count,
  }),
  baking: count,
  /** Batches of today that are not out yet, the next one first. */
  ovens: z.array(
    z.object({
      id: z.string(),
      productName: localizedTextSchema,
      scheduledOutAt: z.string(),
      status: batchStatusSchema,
      available: count,
      quantity: count,
    }),
  ),
  delivering: count,
  waitingShipper: count,
});
export type Dashboard = z.infer<typeof dashboardSchema>;
