'use client';

import { meSchema } from '@scorns/shared/auth';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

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
    router.push('/admin/login');
  }

  if (me.isPending) return <p className="text-muted-foreground">{auth('loading')}</p>;
  if (me.isError) return <p className="text-destructive">{t('error')}</p>;
  if (me.data.state === 'anonymous') {
    return (
      <Link href="/admin/login" className="underline underline-offset-4">
        {auth('staffTitle')}
      </Link>
    );
  }
  if (me.data.state === 'forbidden') {
    return (
      <div className="flex flex-col items-center gap-4">
        <p role="alert" className="text-destructive">
          {t('noAccess')}
        </p>
        <Button variant="outline" onClick={signOut}>
          {auth('signOut')}
        </Button>
      </div>
    );
  }

  const { user } = me.data;
  return (
    <div className="flex flex-col items-center gap-3">
      <p data-testid="signed-in">{auth('signedInAs', { name: user.name })}</p>
      <p className="text-muted-foreground">{t('yourRole', { role: t(`roles.${user.role}`) })}</p>
      <Button variant="outline" onClick={signOut}>
        {auth('signOut')}
      </Button>
    </div>
  );
}
