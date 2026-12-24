import { cn } from 'cn';
import { photoUrl } from '@/utils/image';
import type { SitePhoto as Photo } from '@/utils/site-photos';

const WIDTHS = [480, 768, 1200, 1600];

/** A page photo that fills its frame; give the frame its shape with `className`. */
export function SitePhoto({
  photo,
  alt,
  sizes,
  className,
  priority = false,
}: {
  photo: Photo;
  alt: string;
  /** How wide the photo is shown, so the browser picks the smallest file that is sharp enough. */
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const widths = [...new Set(WIDTHS.map((width) => Math.min(width, photo.width)))];
  return (
    // biome-ignore lint/performance/noImgElement: Cloudinary already resizes and converts the photo
    <img
      src={photoUrl(photo.url, widths.at(-1) as number)}
      srcSet={widths.map((width) => `${photoUrl(photo.url, width)} ${width}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={cn('h-full w-full object-cover', className)}
    />
  );
}

/** The author line some licences ask for. */
export function PhotoCredit({ photo, label }: { photo: Photo; label: string }) {
  if (!photo.credit) return null;
  return (
    <p className="mt-1 text-muted-foreground text-xs">
      {label}:{' '}
      <a href={photo.credit.href} target="_blank" rel="noreferrer" className="underline">
        {photo.credit.label}
      </a>
    </p>
  );
}
