// Shapes used by the development tools under /dev.
import { z } from 'zod';

/** A sign-in code that would have been sent by SMS. */
export const otpMessageSchema = z.object({
  phoneNumber: z.string(),
  code: z.string(),
  sentAt: z.string(),
  expiresAt: z.string(),
});
export type OtpMessage = z.infer<typeof otpMessageSchema>;

export const otpInboxSchema = z.object({ items: z.array(otpMessageSchema) });
