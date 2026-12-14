import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Local development shares the repo-root .env with the API; hosting platforms set real variables.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  transpilePackages: ['@scorns/domain', '@scorns/i18n', '@scorns/shared', '@scorns/ui-tokens'],
  // The browser only calls /api/*, so auth cookies stay first-party (ADR-0002).
  async rewrites() {
    return [
      // Better Auth expects its own path, so this one keeps the /api prefix.
      { source: '/api/auth/:path*', destination: `${apiOrigin}/api/auth/:path*` },
      { source: '/api/:path*', destination: `${apiOrigin}/:path*` },
    ];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
