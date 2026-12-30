import { RecipePage } from '@/components/admin/recipe-page';
import { requireRole } from '@/services/server-session';

export default async function OneRecipePage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const user = await requireRole(['ADMIN', 'BAKER']);
  const { productId } = await params;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <RecipePage productId={productId} canEdit={user.role === 'ADMIN'} />
    </main>
  );
}
