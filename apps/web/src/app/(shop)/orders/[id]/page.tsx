import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { OrderView } from '@/components/shop/order-view';
import { getServerUser } from '@/services/server-session';

export const metadata: Metadata = { robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function OrderPage({ params }: Props) {
  // Orders belong to a signed-in customer; the API also checks that the order is theirs.
  if (!(await getServerUser())) redirect('/login');
  const { id } = await params;
  const t = await getTranslations('order');
  return (
    <main
      id="content"
      className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8"
      aria-label={t('label')}
    >
      <OrderView id={id} apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'} />
    </main>
  );
}
