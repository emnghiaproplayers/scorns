import { photoUrl } from '@/utils/image';

/** One product photo, or a quiet placeholder while the admin has not added one. */
export function ProductPhoto({
  url,
  alt,
  width,
  missing,
  priority = false,
}: {
  url: string | undefined;
  alt: string;
  width: number;
  missing: string;
  priority?: boolean;
}) {
  if (!url) {
    return (
      <div className="flex aspect-4/3 w-full items-center justify-center rounded-md bg-muted text-muted-foreground text-sm">
        {missing}
      </div>
    );
  }
  return (
    // biome-ignore lint/performance/noImgElement: Cloudinary already resizes and converts the photo
    <img
      src={photoUrl(url, width)}
      alt={alt}
      width={width}
      height={Math.round((width * 3) / 4)}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className="aspect-4/3 w-full rounded-md object-cover"
    />
  );
}
