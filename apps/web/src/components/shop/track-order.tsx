'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { PhoneSignIn } from '@/components/auth/phone-sign-in';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { fetchMyOrders } from '@/services/orders';

/**
 * Finds one of your own orders by its code. Proving the phone number comes first: the list only ever
 * holds the signed-in person's orders, so a code alone never shows somebody else's.
 */
export function TrackOrder({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('track');
  const router = useRouter();
  const [code, setCode] = useState('');
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<'notFound' | 'failed' | null>(null);
  const [busy, setBusy] = useState(false);

  async function find() {
    setBusy(true);
    setProblem(null);
    try {
      // The server looks the code up, so an order on a later page is found too.
      const found = await fetchMyOrders({ code: code.trim() });
      if (found === null) {
        if (phoneEnabled) setAsking(true);
        else router.push('/login');
        return;
      }
      const order = found.items[0];
      if (order) router.push(`/orders/${order.id}`);
      else setProblem('notFound');
    } catch {
      setProblem('failed');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void find();
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">{t('intro')}</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          {t('code')}
          <input
            className="h-11 w-full rounded-md border bg-card px-3 font-mono uppercase"
            name="order-code"
            autoComplete="off"
            maxLength={16}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
        </label>
        <Button type="submit" disabled={busy}>
          <Search aria-hidden="true" />
          {t('find')}
        </Button>
      </form>
      {problem && (
        <p role="alert" className="text-destructive">
          {t(problem)}
        </p>
      )}
      <Link href="/menu" className="underline underline-offset-4">
        {t('menu')}
      </Link>
      {asking && (
        <Modal title={t('verify')} closeLabel={t('close')} onClose={() => setAsking(false)}>
          <PhoneSignIn
            onVerified={() => {
              setAsking(false);
              return find();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
