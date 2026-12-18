import { OrderDetail } from '@/components/admin/order-detail';
import { requireRole } from '@/services/server-session';

export default async function AdminOrderPage({ params }: { params: Promise<{ code: string }> }) {
  await requireRole(['ADMIN', 'COUNTER_STAFF']);
  const { code } = await params;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 p-6 pt-20 print:pt-0">
      <OrderDetail code={code} />
    </main>
  );
}
