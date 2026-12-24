'use client';

import { User } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { authClient } from '@/services/auth-client';

/** "Sign in", or the signed-in person's name. */
export function AccountLink() {
  const t = useTranslations('auth');
  const { data } = authClient.useSession();

  const label = data ? t('signedInAs', { name: data.user.name }) : t('signIn');
  return (
    <Link
      href={data ? '/account' : '/login'}
      title={label}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-muted/60"
    >
      <User className="size-5" aria-hidden="true" />
      <span className="max-sm:sr-only">{label}</span>
    </Link>
  );
}
