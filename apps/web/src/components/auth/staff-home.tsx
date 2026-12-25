'use client';

import { meSchema } from '@scorns/shared/auth';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { placesFor } from '@/components/admin/nav-links';
import { LoadingBlock } from '@/components/ui/skeleton';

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
    <div className="flex flex-col gap-4">
      <p data-testid="signed-in">{auth('signedInAs', { name: user.name })}</p>
      <p className="text-muted-foreground">{t('yourRole', { role: t(`roles.${user.role}`) })}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {placesFor(user.role)
          .filter((place) => place.key !== 'home')
          .map(({ href, key, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-28 flex-col items-start justify-center gap-3 rounded-xl border bg-card p-4 font-semibold shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="grid size-10 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                {t(key)}
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}
