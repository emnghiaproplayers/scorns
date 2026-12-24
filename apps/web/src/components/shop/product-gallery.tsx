'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ProductPhoto } from '@/components/shop/product-photo';
import { Button } from '@/components/ui/button';
import { photoUrl } from '@/utils/image';

/**
 * The pictures of one product: a big one, thumbnails to switch, and a full-screen view with arrows,
 * the keyboard and swiping. Nothing here reloads the page.
 */
export function ProductGallery({
  images,
  name,
  missing,
}: {
  images: string[];
  name: string;
  missing: string;
}) {
  const t = useTranslations('shop.product.gallery');
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const go = (step: number) => setIndex((current) => (current + step + count) % count);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  if (count === 0) return <ProductPhoto url={undefined} alt={name} width={800} missing={missing} />;

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        className="cursor-zoom-in rounded-md text-left"
        aria-label={t('enlarge')}
        onClick={() => setOpen(true)}
      >
        <ProductPhoto url={images[index]} alt={name} width={800} missing={missing} priority />
      </button>
      {count > 1 && (
        <ul className="grid grid-cols-4 gap-2" aria-label={t('thumbnails')}>
          {images.map((url, position) => (
            <li key={url}>
              <button
                type="button"
                className={`w-full rounded-md border-2 ${position === index ? 'border-primary' : 'border-transparent opacity-80 hover:opacity-100'}`}
                aria-label={t('show', { number: position + 1, total: count })}
                aria-current={position === index}
                onClick={() => setIndex(position)}
              >
                <ProductPhoto url={url} alt="" width={200} missing="" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-label={name}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') go(-1);
          if (event.key === 'ArrowRight') go(1);
        }}
        className="m-auto max-h-[96vh] w-[min(64rem,96vw)] rounded-lg border bg-background p-3 text-foreground backdrop:bg-black/80"
      >
        {open && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p aria-live="polite" className="text-sm">
                {t('counter', { number: index + 1, total: count })}
              </p>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t('close')}
                title={t('close')}
                onClick={() => setOpen(false)}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <div
              className="flex items-center gap-2"
              onTouchStart={(event) => {
                touchX.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                const start = touchX.current;
                const end = event.changedTouches[0]?.clientX;
                touchX.current = null;
                if (start === null || end === undefined || Math.abs(end - start) < 40) return;
                go(end < start ? 1 : -1);
              }}
            >
              {count > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label={t('previous')}
                  onClick={() => go(-1)}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
              )}
              {/* biome-ignore lint/performance/noImgElement: Cloudinary already resizes and converts the photo */}
              <img
                src={photoUrl(images[index] ?? '', 1400)}
                alt={name}
                className="max-h-[78vh] min-w-0 flex-1 rounded-md object-contain"
              />
              {count > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label={t('next')}
                  onClick={() => go(1)}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
