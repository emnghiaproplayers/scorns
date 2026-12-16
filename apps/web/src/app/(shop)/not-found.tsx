import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';

export default async function ShopNotFound() {
  const t = await getTranslations('shop.notFound');
  return (
    <main
      id="content"
      className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center"
    >
      <p className="text-6xl" aria-hidden="true">
        404
      </p>
      <h1 className="text-4xl">{t('title')}</h1>
      <p className="text-muted-foreground">{t('lead')}</p>
      <Button asChild>
        <Link href="/menu">{t('home')}</Link>
      </Button>
    </main>
  );
}
