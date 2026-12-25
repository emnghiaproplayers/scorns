'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { authClient } from '@/services/auth-client';

export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('auth');
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push('/login');
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? 'icon' : 'default'}
      aria-label={compact ? t('signOut') : undefined}
      title={compact ? t('signOut') : undefined}
      onClick={signOut}
    >
      <LogOut aria-hidden="true" />
      {!compact && t('signOut')}
    </Button>
  );
}
