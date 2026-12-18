import { normalizeVnPhone } from '@scorns/domain/phone';
import { z } from 'zod';

// A blank line in .env means "not set".
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Turns on the /dev/* tools, among them the inbox that replaces SMS. */
  DEMO_MODE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  /** Comma-separated list of browser origins allowed to open a socket. */
  WEB_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((value) => value.split(',').map((origin) => origin.trim().replace(/\/$/, '')))
    .pipe(z.array(z.url())),
  DATABASE_URL: z.string().optional(),
  BETTER_AUTH_SECRET: optional(z.string().min(32)),
  /** The address people see in the browser: the website, which proxies /api/auth to here. */
  BETTER_AUTH_URL: optional(z.url()),
  GOOGLE_CLIENT_ID: optional(z.string()),
  GOOGLE_CLIENT_SECRET: optional(z.string()),
  /** Cloudinary account for product photos. Without all three, image upload answers 503. */
  CLOUDINARY_CLOUD_NAME: optional(z.string()),
  CLOUDINARY_API_KEY: optional(z.string()),
  CLOUDINARY_API_SECRET: optional(z.string()),
  PAYMENT_PROVIDER: z.enum(['sepay']).default('sepay'),
  /** SePay webhook secret and the account customers transfer to. Without all three, no payments. */
  SEPAY_WEBHOOK_SECRET: optional(z.string().min(16)),
  SEPAY_BANK_ACCOUNT: optional(z.string().regex(/^[A-Za-z0-9]{1,19}$/)),
  SEPAY_BANK_CODE: optional(z.string()),
  /** Shared secret for scheduled jobs (POST /internal/jobs/sweep). Without it the endpoint answers 503. */
  JOB_SECRET: optional(z.string().min(16)),
  /** Telegram Gateway access token. Without it every code goes to the dev inbox. */
  TELEGRAM_GATEWAY_TOKEN: optional(z.string()),
  /** Comma-separated numbers whose codes go to Telegram: the free one is the account owner's own. */
  TELEGRAM_OTP_PHONES: z
    .string()
    .default('')
    .transform((value) => value.split(',').flatMap((phone) => normalizeVnPhone(phone) ?? [])),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);
