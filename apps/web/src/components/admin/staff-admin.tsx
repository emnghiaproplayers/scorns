'use client';

import { STAFF_ROLES } from '@scorns/shared/auth';
import type { NewStaff, StaffMember, StaffUpdate } from '@scorns/shared/staff';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, LockOpen, UserCog, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { Pager } from '@/components/ui/pager';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ApiError } from '@/services/admin-catalog';
import { addStaff, fetchStaff, STAFF_PER_PAGE, updateStaff } from '@/services/back-office';

const KEY = ['admin', 'staff'];
const label = 'flex flex-col gap-1 text-sm';
const PROBLEMS = ['SELF_CHANGE', 'LAST_ADMIN', 'SHIPPER_BUSY', 'CONFLICT'] as const;

function Problem({ error }: { error: unknown }) {
  const t = useTranslations('staff');
  if (!error) return null;
  const code = error instanceof ApiError ? PROBLEMS.find((item) => item === error.code) : undefined;
  return (
    <p role="alert" className="text-destructive text-sm">
      {t(`problem.${code ?? 'other'}`)}
    </p>
  );
}

/** A labelled list of the staff roles. */
function RoleField({ text, defaultValue }: { text: string; defaultValue: StaffMember['role'] }) {
  const roles = useTranslations('admin.roles');
  return (
    <label className={label}>
      {text}
      <select className={fieldClass} name="role" defaultValue={defaultValue}>
        {STAFF_ROLES.map((role) => (
          <option key={role} value={role}>
            {roles(role)}
          </option>
        ))}
      </select>
    </label>
  );
}

function NewStaffForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations('staff');
  const queryClient = useQueryClient();
  // Making another admin is asked for twice.
  const [confirming, setConfirming] = useState<NewStaff | null>(null);
  const create = useMutation({
    mutationFn: addStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      onDone();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: NewStaff = {
      name: String(form.get('name')),
      email: String(form.get('email')),
      password: String(form.get('password')),
      role: String(form.get('role')) as NewStaff['role'],
    };
    if (input.role === 'ADMIN' && !confirming) setConfirming(input);
    else create.mutate(input);
  }

  return (
    <form
      method="post"
      onSubmit={submit}
      onChange={() => setConfirming(null)}
      className="flex flex-col gap-3"
    >
      <label className={label}>
        {t('name')}
        <input className={fieldClass} name="name" maxLength={60} required />
      </label>
      <label className={label}>
        {t('email')}
        <input className={fieldClass} name="email" type="email" autoComplete="off" required />
      </label>
      <label className={label}>
        {t('password')}
        <input
          className={fieldClass}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </label>
      <RoleField text={t('role')} defaultValue="COUNTER_STAFF" />
      {confirming && <p role="alert">{t('confirmAdmin')}</p>}
      <Problem error={create.error} />
      <Button type="submit" disabled={create.isPending}>
        <UserPlus aria-hidden="true" />
        {confirming ? t('createAdmin') : t('create')}
      </Button>
    </form>
  );
}

type Asking = { member: StaffMember; kind: 'role' | 'lock' };

/** Both changes sign the person out, so each one is confirmed. */
function ChangeForm({ member, kind, onDone }: Asking & { onDone: () => void }) {
  const t = useTranslations('staff');
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: (input: StaffUpdate) => updateStaff(member.id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      onDone();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const role = new FormData(event.currentTarget).get('role') as StaffMember['role'] | null;
    change.mutate(kind === 'role' && role ? { role } : { locked: !member.locked });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {kind === 'role' ? (
        <RoleField text={t('roleOf', { name: member.name })} defaultValue={member.role} />
      ) : (
        <p>{t(member.locked ? 'confirmUnlock' : 'confirmLock', { name: member.name })}</p>
      )}
      <p className="text-muted-foreground text-sm">{t('signsOut')}</p>
      <Problem error={change.error} />
      <Button type="submit" disabled={change.isPending}>
        {t('confirm')}
      </Button>
    </form>
  );
}

export function StaffAdmin({ myId }: { myId: string }) {
  const t = useTranslations('staff');
  const roles = useTranslations('admin.roles');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState<Asking | null>(null);
  const staff = useQuery({
    queryKey: [...KEY, page],
    queryFn: () => fetchStaff(page),
    placeholderData: keepPreviousData,
    retry: false,
  });

  if (staff.isPending) return <LoadingBlock label={t('loading')} />;
  if (staff.isError) return <p className="text-destructive">{t('problem.other')}</p>;
  const { items, total } = staff.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setAdding(true)}>
          <UserPlus aria-hidden="true" />
          {t('add')}
        </Button>
      </div>
      <Table className="table-fixed max-md:block">
        <TableHead className="max-md:hidden">
          <tr>
            <TableHeader className="w-[30%]">{t('head.person')}</TableHeader>
            <TableHeader className="w-[18%]">{t('head.role')}</TableHeader>
            <TableHeader className="w-[18%]">{t('head.state')}</TableHeader>
            <TableHeader>{t('head.actions')}</TableHeader>
          </tr>
        </TableHead>
        <tbody className="max-md:block">
          {items.map((member) => (
            <TableRow key={member.id} className="max-md:block max-md:py-2" data-testid="staff-row">
              <TableCell className="break-words align-middle max-md:block max-md:py-1">
                <p className="font-semibold">{member.name}</p>
                <p className="text-muted-foreground text-sm">{member.email}</p>
              </TableCell>
              <TableCell className="align-middle max-md:block max-md:py-1">
                <Badge variant="secondary">{roles(member.role)}</Badge>
              </TableCell>
              <TableCell className="align-middle max-md:block max-md:py-1">
                <span className={member.locked ? 'text-destructive' : ''}>
                  {t(member.locked ? 'locked' : 'active')}
                </span>
              </TableCell>
              <TableCell className="align-middle max-md:block max-md:py-1">
                {member.id === myId ? (
                  <span className="text-muted-foreground text-sm">{t('you')}</span>
                ) : (
                  <span className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setAsking({ member, kind: 'role' })}
                    >
                      <UserCog aria-hidden="true" />
                      {t('changeRole')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setAsking({ member, kind: 'lock' })}
                    >
                      {member.locked ? (
                        <LockOpen aria-hidden="true" />
                      ) : (
                        <Lock aria-hidden="true" />
                      )}
                      {t(member.locked ? 'unlock' : 'lock')}
                    </Button>
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <Pager page={page} pageCount={Math.ceil(total / STAFF_PER_PAGE)} setPage={setPage} />

      {adding && (
        <Modal title={t('add')} closeLabel={t('closeDialog')} onClose={() => setAdding(false)}>
          <NewStaffForm onDone={() => setAdding(false)} />
        </Modal>
      )}
      {asking && (
        <Modal
          title={t(
            asking.kind === 'role' ? 'changeRole' : asking.member.locked ? 'unlock' : 'lock',
          )}
          closeLabel={t('closeDialog')}
          onClose={() => setAsking(null)}
        >
          <ChangeForm {...asking} onDone={() => setAsking(null)} />
        </Modal>
      )}
    </div>
  );
}
