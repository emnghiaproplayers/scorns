/** The public address of the website, for links that must be absolute (sitemap, share cards). */
export const siteUrl = (process.env.SITE_URL ?? 'https://scorns.vercel.app').replace(/\/$/, '');
