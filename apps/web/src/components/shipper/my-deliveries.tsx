'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { DeliverySummary } from '@/components/shipper/delivery-summary';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchMyDeliveries } from '@/services/shipping';
import { useStaffSignal } from '@/services/staff-signal';

const KEY = 'my-deliveries';

export function MyDeliveries({ apiOrigin }: { apiOrigin: string }) {
  const t = useTranslations('delivery');
  const common = useTranslations('admin');
  const mine = useQuery({
    queryKey: [KEY],
    queryFn: fetchMyDeliveries,
    refetchInterval: 20_000,
    retry: false,
  });
  useStaffSignal(apiOrigin, mine.data?.watchToken ?? null, KEY);

  if (mine.isPending) return <LoadingBlock label={t('loading')} />;
  if (mine.isError) return <p className="text-destructive">{common('error')}</p>;
  if (mine.data.items.length === 0) {
    return <p className="text-muted-foreground">{t('noneForMe')}</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {mine.data.items.map((job) => (
        <li key={job.code}>
          <Link
            href={`/shipper/${job.code}`}
            className="flex items-center gap-2 rounded-xl border bg-card p-4 shadow-soft transition hover:shadow-lift"
          >
            <div className="min-w-0 flex-1">
              <DeliverySummary job={job} />
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
