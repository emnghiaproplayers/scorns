'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { authClient } from '@/lib/auth-client';

/** "Sign in", or the signed-in person's name. */
export function AccountLink() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const { data } = authClient.useSession();

  return (
    <Link href={`/${locale}/login`} className="underline underline-offset-4">
      {data ? t('signedInAs', { name: data.user.name }) : t('signIn')}
    </Link>
  );
}
