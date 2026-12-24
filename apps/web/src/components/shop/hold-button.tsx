'use client';

import { MAX_PER_BATCH } from '@scorns/domain/order';
import { formatVnTime } from '@scorns/domain/time';
import type { LocalizedText } from '@scorns/shared/catalog';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { addToCart } from '@/services/cart';

type Props = {
  bakeBatchId: string;
  productSlug: string;
  productName: LocalizedText;
  unitPriceVnd: number;
  scheduledOutAt: string;
  available: number;
  /** When holding opens for everyone (ISO 8601). */
  opensAt: string;
};

/** Puts one portion of a batch in the cart. Nothing reloads; the cart link shows what changed. */
export function HoldButton({ available, opensAt, ...line }: Props) {
  const t = useTranslations('shop.product');
  const [state, setState] = useState<'idle' | 'added' | 'max'>('idle');
  const open = new Date(opensAt).getTime() <= Date.now();

  if (available < 1) return null;
  if (!open) {
    return (
      <span className="text-muted-foreground text-sm">
        {t('holdOpensAt', { time: formatVnTime(new Date(opensAt)) })}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        onClick={() =>
          setState(addToCart(line, Math.min(MAX_PER_BATCH, available)) ? 'added' : 'max')
        }
      >
        <ShoppingBag aria-hidden="true" />
        {t('hold')}
      </Button>
      {state === 'added' && (
        <span role="status" className="text-sm">
          {t('holdAdded')}{' '}
          <Link href="/cart" className="underline underline-offset-4">
            {t('viewCart')}
          </Link>
        </span>
      )}
      {state === 'max' && (
        <span role="status" className="text-muted-foreground text-sm">
          {t('holdMax', { max: Math.min(MAX_PER_BATCH, available) })}
        </span>
      )}
    </span>
  );
}
