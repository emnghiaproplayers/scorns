'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { authClient } from '@/services/auth-client';

/** "Sign in", or the signed-in person's name. */
export function AccountLink() {
  const t = useTranslations('auth');
  const { data } = authClient.useSession();

  return (
    <Link href={data ? '/account' : '/login'} className="underline underline-offset-4">
      {data ? t('signedInAs', { name: data.user.name }) : t('signIn')}
    </Link>
  );
}
