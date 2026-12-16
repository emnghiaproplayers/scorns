import { OTP_RULES } from '@scorns/domain/otp-limits';
import type { ApiSources } from '@scorns/shared/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { createDevOtpSender } from '../adapters/otp-sender';
import { createTelegramOtpSender, preferTelegram } from '../adapters/telegram-otp-sender';
import { createCurrentUser } from '../middleware/current-user';
import { createAuth } from '../services/auth-service';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { prisma } from './database';
import { env } from './env';

const { BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: baseURL } = env;
const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;

// Demo deployments show the codes on /dev/otp-inbox instead of sending SMS.
const devOtp = env.DEMO_MODE
  ? createDevOtpSender({
      ttlSeconds: OTP_RULES.codeTtlSeconds,
      log: (entry, message) => logger.info(entry, message),
    })
  : null;

const sendOtp =
  devOtp && env.TELEGRAM_GATEWAY_TOKEN
    ? preferTelegram({
        telegram: createTelegramOtpSender({
          token: env.TELEGRAM_GATEWAY_TOKEN,
          ttlSeconds: OTP_RULES.codeTtlSeconds,
        }),
        phoneNumbers: env.TELEGRAM_OTP_PHONES,
        fallback: devOtp.send,
        warn: (entry, message) => logger.warn(entry, message),
      })
    : devOtp?.send;

const auth =
  prisma && secret && baseURL
    ? createAuth({
        database: prismaAdapter(prisma, { provider: 'postgresql' }),
        secret,
        baseURL,
        trustedOrigins: env.WEB_ORIGIN,
        google: clientId && clientSecret ? { clientId, clientSecret } : undefined,
        sendOtp,
      })
    : null;

// The rest of the API keeps working while sign-in is not set up.
if (!auth) logger.warn('sign-in is off: DATABASE_URL, BETTER_AUTH_SECRET or BETTER_AUTH_URL');

export const authHandler = async (request: Request): Promise<Response> =>
  auth
    ? auth.handler(request)
    : Response.json(
        { error: { code: 'AUTH_UNAVAILABLE', message: 'Sign-in is not configured' } },
        { status: 503 },
      );

export const currentUser = auth ? createCurrentUser(auth) : async () => null;

export const updateProfile: ApiSources['updateProfile'] = async (userId, input) => {
  if (!prisma) throw new AppError('DATABASE_UNAVAILABLE', 503, 'No database is configured');
  await prisma.user.update({ where: { id: userId }, data: input });
};

// Anyone can read a code in the inbox and sign in with that number, so only a site running on the
// developer's own machine shows it to everybody.
const localSite = baseURL ? ['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname) : false;

export const devTools = devOtp ? { otpInbox: devOtp.inbox, openToAll: localSite } : undefined;
