'use client';

import { meSchema } from '@scorns/shared/auth';
import { useQuery } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { authClient } from '@/services/auth-client';

/** Asks the API who is here. The API decides; this page only shows the answer. */
export function StaffHome() {
  const t = useTranslations('admin');
  const auth = useTranslations('auth');
  const router = useRouter();
  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: async () => {
      const response = await fetch('/api/admin/me');
      if (response.status === 401) return { state: 'anonymous' } as const;
      if (response.status === 403) return { state: 'forbidden' } as const;
      if (!response.ok) throw new Error(`/admin/me failed with ${response.status}`);
      return { state: 'staff', user: meSchema.parse(await response.json()) } as const;
    },
  });

  async function signOut() {
    await authClient.signOut();
    router.push('/login');
  }

  const state = me.data?.state;
  // Not signed in: the one sign-in page. Signed in but not staff (a customer): the shop.
  useEffect(() => {
    if (state === 'anonymous') router.replace('/login');
    if (state === 'forbidden') router.replace('/');
  }, [state, router]);

  if (me.isPending || state === 'anonymous' || state === 'forbidden') {
    return <LoadingBlock label={auth('loading')} />;
  }
  if (me.isError) return <p className="text-destructive">{t('error')}</p>;

  if (me.data?.state !== 'staff') return null;
  const { user } = me.data;
  return (
    <div className="flex flex-col items-center gap-3">
      <p data-testid="signed-in">{auth('signedInAs', { name: user.name })}</p>
      <p className="text-muted-foreground">{t('yourRole', { role: t(`roles.${user.role}`) })}</p>
      {(user.role === 'ADMIN' || user.role === 'BAKER') && (
        <Link href="/admin/kitchen" className="underline underline-offset-4">
          {t('kitchen')}
        </Link>
      )}
      {(user.role === 'ADMIN' || user.role === 'BAKER') && (
        <Link href="/admin/bakes" className="underline underline-offset-4">
          {t('bakes')}
        </Link>
      )}
      {(user.role === 'ADMIN' || user.role === 'COUNTER_STAFF') && (
        <Link href="/admin/orders" className="underline underline-offset-4">
          {t('orders')}
        </Link>
      )}
      {(user.role === 'ADMIN' || user.role === 'COUNTER_STAFF') && (
        <Link href="/admin/delivery" className="underline underline-offset-4">
          {t('delivery')}
        </Link>
      )}
      {(user.role === 'ADMIN' || user.role === 'SHIPPER') && (
        <Link href="/shipper" className="underline underline-offset-4">
          {t('shipperPages')}
        </Link>
      )}
      {user.role === 'ADMIN' && (
        <Link href="/admin/products" className="underline underline-offset-4">
          {t('products')}
        </Link>
      )}
      <Button variant="outline" onClick={signOut}>
        <LogOut aria-hidden="true" />
        {auth('signOut')}
      </Button>
    </div>
  );
}
