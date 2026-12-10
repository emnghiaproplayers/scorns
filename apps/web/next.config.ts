import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  transpilePackages: ['@scorns/i18n', '@scorns/shared', '@scorns/ui-tokens'],
  // The browser only calls /api/*, so auth cookies stay first-party (ADR-0002).
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/:path*` }];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
