import { DeliveryDetail } from '@/components/shipper/delivery-detail';

export default async function ShipperDeliveryPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 p-4 pt-20">
      <DeliveryDetail
        code={code.toUpperCase()}
        apiOrigin={process.env.API_ORIGIN ?? 'http://localhost:4000'}
      />
    </main>
  );
}
