'use client';

import type { DeliveryZone } from '@scorns/shared/delivery';
import type { DeliveryJob, Shipper } from '@scorns/shared/shipping';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { DeliveryBody, DeliveryState } from '@/components/shipper/delivery-summary';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePaged } from '@/hooks/use-paged';
import { ApiError } from '@/services/admin-catalog';
import { addShipper, assignShipper, fetchDeliveryBoard, saveZones } from '@/services/shipping';
import { useStaffSignal } from '@/services/staff-signal';

const KEY = 'admin-delivery';

function AssignForm({ job, shippers }: { job: DeliveryJob; shippers: Shipper[] }) {
  const t = useTranslations('delivery');
  const queryClient = useQueryClient();
  const assign = useMutation({
    mutationFn: (shipperId: string) => assignShipper(job.code, shipperId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
  const open = job.status === 'PENDING' || job.status === 'ASSIGNED';

  if (!open) return <p className="text-sm">{t('carriedBy', { name: job.shipper?.name ?? '—' })}</p>;
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="md:sr-only">{t('shipper')}</span>
      <select
        className={fieldClass}
        value={job.shipper?.id ?? ''}
        disabled={assign.isPending}
        onChange={(event) => event.target.value && assign.mutate(event.target.value)}
      >
        <option value="">{t('chooseShipper')}</option>
        {shippers.map((shipper) => (
          <option key={shipper.id} value={shipper.id}>
            {shipper.name}
          </option>
        ))}
      </select>
      {assign.isError && (
        <span role="alert" className="text-destructive">
          {t('assignFailed')}
        </span>
      )}
    </label>
  );
}

function AddShipper() {
  const t = useTranslations('delivery');
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden="true" />
        {t('newShipper')}
      </Button>
      {open && (
        <Modal title={t('newShipper')} closeLabel={t('close')} onClose={() => setOpen(false)}>
          <ShipperForm />
        </Modal>
      )}
    </>
  );
}

function ZonesForm({ zones }: { zones: DeliveryZone[] }) {
  const t = useTranslations('delivery');
  const queryClient = useQueryClient();
  const [lines, setLines] = useState(() =>
    zones.map((zone) => ({ key: zone.toKm, toKm: String(zone.toKm), fee: String(zone.feeVnd) })),
  );
  const save = useMutation({
    mutationFn: () =>
      saveZones({
        zones: lines.map((line) => ({ toKm: Number(line.toKm), feeVnd: Number(line.fee) })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] });
      queryClient.invalidateQueries({ queryKey: ['delivery-area'] });
    },
  });
  const set = (index: number, patch: { toKm?: string; fee?: string }) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));

  return (
    <form
      className="flex flex-col gap-3 rounded-md border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="text-2xl">{t('zones')}</h2>
      {lines.map((line, index) => (
        <div key={line.key} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t('upToKm')}
            <input
              className={fieldClass}
              type="number"
              step="0.5"
              min="0.5"
              max="30"
              required
              value={line.toKm}
              onChange={(event) => set(index, { toKm: event.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t('feeVnd')}
            <input
              className={fieldClass}
              type="number"
              step="1000"
              min="0"
              required
              value={line.fee}
              onChange={(event) => set(index, { fee: event.target.value })}
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            disabled={lines.length === 1}
            onClick={() => setLines(lines.filter((_, i) => i !== index))}
          >
            <Trash2 aria-hidden="true" />
            {t('removeZone')}
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={lines.length >= 6}
          onClick={() => setLines([...lines, { key: Date.now(), toKm: '', fee: '' }])}
        >
          <Plus aria-hidden="true" />
          {t('addZone')}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          <Check aria-hidden="true" />
          {t('saveZones')}
        </Button>
      </div>
      {save.isSuccess && <p role="status">{t('zonesSaved')}</p>}
      {save.isError && (
        <p role="alert" className="text-destructive">
          {t('zonesFailed')}
        </p>
      )}
    </form>
  );
}

function ShipperForm() {
  const t = useTranslations('delivery');
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: addShipper,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  });
  const taken = create.error instanceof ApiError && create.error.status === 409;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    create.mutate(
      {
        name: String(form.get('name')),
        email: String(form.get('email')),
        password: String(form.get('password')),
      },
      { onSuccess: () => element.reset() },
    );
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        {t('shipperName')}
        <input className={fieldClass} name="name" maxLength={60} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {t('shipperEmail')}
        <input className={fieldClass} name="email" type="email" autoComplete="off" required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {t('shipperPassword')}
        <input
          className={fieldClass}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </label>
      <div>
        <Button type="submit" disabled={create.isPending}>
          <UserPlus aria-hidden="true" />
          {t('createShipper')}
        </Button>
      </div>
      {create.isSuccess && <p role="status">{t('shipperCreated')}</p>}
      {create.isError && (
        <p role="alert" className="text-destructive">
          {t(taken ? 'emailTaken' : 'shipperFailed')}
        </p>
      )}
    </form>
  );
}

/** The counter gives each delivery to a shipper; the admin also sets fees and adds shippers. */
export function DeliveryAdmin({ apiOrigin, isAdmin }: { apiOrigin: string; isAdmin: boolean }) {
  const t = useTranslations('delivery');
  const common = useTranslations('admin');
  const board = useQuery({
    queryKey: [KEY],
    queryFn: fetchDeliveryBoard,
    refetchInterval: 20_000,
    retry: false,
  });
  useStaffSignal(apiOrigin, board.data?.watchToken ?? null, KEY);
  const paged = usePaged(board.data?.items ?? [], 10);

  if (board.isPending) return <LoadingBlock label={t('loading')} />;
  if (board.isError) return <p className="text-destructive">{common('error')}</p>;
  const { items, shippers, zones } = board.data;

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <div className="flex justify-end">
          <AddShipper />
        </div>
      )}
      <Table className="table-fixed max-md:block">
        <TableHead className="max-md:hidden">
          <tr>
            <TableHeader className="w-[22%]">{t('head.order')}</TableHeader>
            <TableHeader>{t('head.where')}</TableHeader>
            <TableHeader className="w-[26%]">{t('head.shipper')}</TableHeader>
          </tr>
        </TableHead>
        <tbody className="max-md:block">
          {paged.shown.map((job) => (
            <TableRow
              key={job.code}
              className="max-md:block max-md:py-2"
              data-testid="delivery-card"
            >
              <TableCell className="align-top max-md:block max-md:py-1">
                <DeliveryState job={job} />
              </TableCell>
              <TableCell className="align-top max-md:block max-md:py-1">
                <DeliveryBody job={job} />
              </TableCell>
              <TableCell className="align-top max-md:block max-md:py-1">
                <AssignForm job={job} shippers={shippers} />
              </TableCell>
            </TableRow>
          ))}
          {items.length === 0 && (
            <tr className="max-md:block">
              <td colSpan={3} className="px-3 py-4 text-center text-muted-foreground max-md:block">
                {t('nothing')}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pager {...paged} />
      {isAdmin && (
        <div className="max-w-xl">
          <ZonesForm zones={zones} />
        </div>
      )}
    </div>
  );
}
