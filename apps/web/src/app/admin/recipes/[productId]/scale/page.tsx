import { BatchScaler } from '@/components/admin/batch-scaler';
import { requireRole } from '@/services/server-session';

export default async function ScaleRecipePage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  await requireRole(['ADMIN', 'BAKER']);
  const { productId } = await params;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-6 print:gap-3 print:p-0">
      <BatchScaler productId={productId} />
    </main>
  );
}
