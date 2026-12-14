import { prismaAdapter } from 'better-auth/adapters/prisma';
import { createAuth } from '../modules/auth/auth';
import { createCurrentUser } from '../modules/auth/current-user';
import { prisma } from './database';
import { env } from './env';
import { logger } from './logger';

const { BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: baseURL } = env;
const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;

const auth =
  prisma && secret && baseURL
    ? createAuth({
        database: prismaAdapter(prisma, { provider: 'postgresql' }),
        secret,
        baseURL,
        trustedOrigins: env.WEB_ORIGIN,
        google: clientId && clientSecret ? { clientId, clientSecret } : undefined,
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
