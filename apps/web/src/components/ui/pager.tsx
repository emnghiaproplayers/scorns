'use client';

import { useTranslations } from 'next-intl';
import { Pagination } from '@/components/ui/pagination';

/** Page buttons for a list that changes page without leaving it. */
export function Pager(props: { page: number; pageCount: number; setPage: (page: number) => void }) {
  const t = useTranslations('common.pagination');
  return (
    <Pagination
      page={props.page}
      pageCount={props.pageCount}
      onChange={props.setPage}
      labels={{ nav: t('nav'), previous: t('previous'), next: t('next') }}
    />
  );
}
