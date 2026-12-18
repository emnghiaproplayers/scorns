import { getTranslations } from 'next-intl/server';
import { OrderBoard } from '@/components/admin/order-board';
import { requireRole } from '@/services/server-session';

export default async function AdminOrdersPage() {
  // The counter and the admin run the order board; everyone else is sent away before anything is drawn.
  await requireRole(['ADMIN', 'COUNTER_STAFF']);
  const t = await getTranslations('adminOrders');

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-6 pt-20">
      <h1 className="text-4xl print:hidden">{t('title')}</h1>
      <OrderBoard apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'} />
    </main>
  );
}
