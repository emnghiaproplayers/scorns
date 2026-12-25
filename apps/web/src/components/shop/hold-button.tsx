'use client';

import { MAX_PER_BATCH } from '@scorns/domain/order';
import { formatVnTime } from '@scorns/domain/time';
import type { LocalizedText } from '@scorns/shared/catalog';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { addToCart } from '@/services/cart';
import { flyToCart } from '@/utils/fly-to-cart';

type Props = {
  bakeBatchId: string;
  productSlug: string;
  productName: LocalizedText;
  unitPriceVnd: number;
  scheduledOutAt: string;
  imageUrl: string | null;
  available: number;
  /** When holding opens for everyone (ISO 8601). */
  opensAt: string;
};

/** Puts one portion of a batch in the cart. Nothing reloads; the cart link shows what changed. */
export function HoldButton({ available, opensAt, ...line }: Props) {
  const t = useTranslations('shop.product');
  const toast = useToast();
  // After the first press the way to the cart is offered next to the button.
  const [pressed, setPressed] = useState(false);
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
        onClick={(event) => {
          const max = Math.min(MAX_PER_BATCH, available);
          if (addToCart(line, max)) {
            flyToCart(event.currentTarget, line.imageUrl);
            toast(<span className="font-semibold text-success">{t('holdAdded')}</span>);
          } else {
            toast(t('holdMax', { max }), 'info');
          }
          setPressed(true);
        }}
      >
        <ShoppingBag aria-hidden="true" />
        {t('hold')}
      </Button>
      {pressed && (
        <Button asChild size="sm" variant="outline">
          <Link href="/cart" className="animate-pop">
            {t('viewCart')}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      )}
    </span>
  );
}
