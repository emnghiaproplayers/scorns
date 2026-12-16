/**
 * Asks Cloudinary for a smaller picture in a modern format. Other addresses are returned unchanged.
 * `f_auto` picks WebP or AVIF per browser and `q_auto` the quality, so photos stay light.
 */
export function photoUrl(url: string, width: number): string {
  const marker = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return url;
  return url.replace(marker, `${marker}f_auto,q_auto,w_${width}/`);
}
