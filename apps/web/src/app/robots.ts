import type { MetadataRoute } from 'next';
import { siteUrl } from '@/utils/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/shipper', '/dev', '/api', '/account', '/welcome'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
