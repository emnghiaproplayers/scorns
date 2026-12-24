'use client';

import type { messages } from '@scorns/i18n';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { Pagination } from '@/components/ui/pagination';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs } from '@/components/ui/tabs';
import { ToastProvider, useToast } from '@/components/ui/toast';

type Props = {
  t: (typeof messages)['en']['styleguide'];
  common: (typeof messages)['en']['common'];
};

function ToastButton({ t }: { t: Props['t'] }) {
  const toast = useToast();
  return (
    <Button type="button" variant="secondary" onClick={() => toast(t.kit.toast)}>
      {t.kit.showToast}
    </Button>
  );
}

export function KitDemo({ t, common }: Props) {
  const [page, setPage] = useState(1);
  return (
    <ToastProvider closeLabel={common.close}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input aria-label={t.kit.field} placeholder={t.kit.field} />
        <Select aria-label={t.kit.list}>
          <option>{t.kit.list}</option>
          <option>{t.productName}</option>
        </Select>
      </div>
      <Tabs
        label={t.components}
        items={[
          {
            value: 'table',
            label: t.kit.price,
            content: (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeader>{t.kit.field}</TableHeader>
                    <TableHeader>{t.kit.quantity}</TableHeader>
                  </TableRow>
                </TableHead>
                <tbody>
                  <TableRow>
                    <TableCell>{t.productName}</TableCell>
                    <TableCell className="tabular-nums">12</TableCell>
                  </TableRow>
                </tbody>
              </Table>
            ),
          },
          {
            value: 'loading',
            label: t.kit.loading,
            content: <LoadingBlock label={t.kit.loading} />,
          },
        ]}
      />
      <Pagination page={page} pageCount={5} onChange={setPage} labels={common.pagination} />
      <div>
        <ToastButton t={t} />
      </div>
    </ToastProvider>
  );
}
