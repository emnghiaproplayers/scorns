import { getTranslations } from 'next-intl/server';
import { DeliveryAdmin } from '@/components/admin/delivery-admin';
import { requireRole } from '@/services/server-session';

export default async function AdminDeliveryPage() {
  // The counter hands deliveries out; the admin also manages fees and shippers.
  const user = await requireRole(['ADMIN', 'COUNTER_STAFF']);
  const t = await getTranslations('delivery');

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-4xl">{t('adminTitle')}</h1>
      <DeliveryAdmin
        apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'}
        isAdmin={user.role === 'ADMIN'}
      />
    </main>
  );
}
