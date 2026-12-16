'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** Shown when a page of the shop fails to load, for example while the API is waking up. */
export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('shop.error');
  return (
    <main
      id="content"
      className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center"
    >
      <h1 className="text-4xl">{t('title')}</h1>
      <p className="text-muted-foreground">{t('lead')}</p>
      <Button onClick={reset}>{t('retry')}</Button>
    </main>
  );
}
