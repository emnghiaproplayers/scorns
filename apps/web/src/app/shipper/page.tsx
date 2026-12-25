import { getTranslations } from 'next-intl/server';
import { MyDeliveries } from '@/components/shipper/my-deliveries';

export default async function ShipperPage() {
  const t = await getTranslations('delivery');

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-3xl">{t('mine')}</h1>
      <MyDeliveries apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'} />
    </main>
  );
}
