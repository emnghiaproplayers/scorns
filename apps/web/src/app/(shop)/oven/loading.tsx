import { getTranslations } from 'next-intl/server';
import { LoadingBlock } from '@/components/ui/skeleton';

export default async function Loading() {
  const t = await getTranslations('common');
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <LoadingBlock label={t('loading')} rows={4} />
    </div>
  );
}
