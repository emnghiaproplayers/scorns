'use client';

import { User } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { authClient } from '@/services/auth-client';
import { cn } from '@/utils/cn';

/** "Sign in", or the signed-in person's name. */
export function AccountLink({ showName = false }: { showName?: boolean }) {
  const t = useTranslations('auth');
  const { data } = authClient.useSession();

  const label = data ? t('signedInAs', { name: data.user.name }) : t('signIn');
  return (
    <Link
      href={data ? '/account' : '/login'}
      title={label}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-muted/60',
        showName && 'min-h-12 gap-3 text-base',
      )}
    >
      <User className="size-5" aria-hidden="true" />
      {/* The bar has room for the name only on wide screens; the phone menu always shows it. */}
      <span className={cn(!showName && 'max-lg:sr-only')}>{label}</span>
    </Link>
  );
}
