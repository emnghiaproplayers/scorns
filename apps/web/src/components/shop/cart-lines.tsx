'use client';

import { formatVnd } from '@scorns/domain/money';
import { MAX_PER_BATCH } from '@scorns/domain/order';
import { formatVnTime } from '@scorns/domain/time';
import { Croissant, Minus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { type CartLine, setCartQuantity } from '@/services/cart';
import { photoUrl } from '@/utils/image';

// Photo and name, price, quantity, line total, remove. On a phone each row folds into two.
const COLUMNS = 'md:grid-cols-[minmax(0,1fr)_6rem_8.5rem_6.5rem_2.5rem]';

/** The cart as a table: one row per batch. */
export function CartLines({ lines }: { lines: CartLine[] }) {
  const t = useTranslations('cart');
  const locale = useLocale() as 'vi' | 'en';

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
      {/* The headings are for the eye; every cell also says what it is to screen readers. */}
      <div
        aria-hidden="true"
        className={`hidden gap-3 bg-muted/40 px-4 py-2 font-semibold text-muted-foreground text-xs uppercase md:grid ${COLUMNS}`}
      >
        <span>{t('column.product')}</span>
        <span className="text-right">{t('column.price')}</span>
        <span className="text-center">{t('column.quantity')}</span>
        <span className="text-right">{t('column.total')}</span>
        <span />
      </div>
      <ul data-testid="cart-lines">
        {lines.map((line) => (
          <li
            key={line.bakeBatchId}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-3 last:border-0 ${COLUMNS}`}
          >
            <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
              {line.imageUrl ? (
                // biome-ignore lint/performance/noImgElement: Cloudinary already resizes the photo
                <img
                  src={photoUrl(line.imageUrl, 160)}
                  alt=""
                  width={64}
                  height={64}
                  className="size-16 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                  <Croissant className="size-6" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0">
                <Link
                  href={`/menu/${line.productSlug}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {line.productName[locale]}
                </Link>
                <span className="block text-muted-foreground text-sm">
                  {t('batchAt', { time: formatVnTime(new Date(line.scheduledOutAt)) })}
                </span>
              </span>
            </div>
            <p className="text-muted-foreground tabular-nums md:text-right">
              <span className="sr-only">{t('column.price')}: </span>
              {formatVnd(line.unitPriceVnd)}
            </p>
            <div className="flex items-center justify-end gap-2 md:justify-center">
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label={t('less')}
                onClick={() => setCartQuantity(line.bakeBatchId, line.quantity - 1)}
              >
                <Minus aria-hidden="true" />
              </Button>
              <span className="w-6 text-center tabular-nums" aria-live="polite">
                {line.quantity}
              </span>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label={t('more')}
                disabled={line.quantity >= MAX_PER_BATCH}
                onClick={() => setCartQuantity(line.bakeBatchId, line.quantity + 1)}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
            <p className="font-semibold tabular-nums md:text-right">
              <span className="sr-only">{t('column.total')}: </span>
              {formatVnd(line.unitPriceVnd * line.quantity)}
            </p>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="justify-self-end"
              aria-label={t('remove')}
              title={t('remove')}
              onClick={() => setCartQuantity(line.bakeBatchId, 0)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
