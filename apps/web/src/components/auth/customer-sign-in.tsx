'use client';

import { homePathForRole } from '@scorns/domain/roles';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PhoneSignIn } from '@/components/auth/phone-sign-in';
import { StaffSignIn } from '@/components/auth/staff-sign-in';
import { Button } from '@/components/ui/button';
import { authClient } from '@/services/auth-client';

/** The one sign-in page. Customers use Google or a phone; staff open the email form. */
export function CustomerSignIn({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('auth');
  const { data, isPending } = authClient.useSession();
  const [failed, setFailed] = useState(false);
  const [staff, setStaff] = useState(false);

  async function signInWithGoogle() {
    setFailed(false);
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/after-login',
      errorCallbackURL: '/login',
    });
    if (error) setFailed(true);
  }

  // Session users carry the admin plugin's role; a customer's is "CUSTOMER".
  const role = (data?.user as { role?: string } | undefined)?.role ?? 'CUSTOMER';

  return (
    <div className="flex flex-col items-center gap-4">
      {isPending ? (
        <p className="text-muted-foreground">{t('loading')}</p>
      ) : data ? (
        <>
          <p data-testid="signed-in">{t('signedInAs', { name: data.user.name })}</p>
          {/* Phone accounts only have a placeholder address. */}
          <p className="text-muted-foreground">{data.user.phoneNumber ?? data.user.email}</p>
          <Button asChild>
            <Link href={homePathForRole(role)}>{t('myArea')}</Link>
          </Button>
          <Button variant="outline" onClick={() => authClient.signOut()}>
            {t('signOut')}
          </Button>
        </>
      ) : staff ? (
        <>
          <h2 className="text-2xl">{t('staffTitle')}</h2>
          <StaffSignIn />
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => setStaff(false)}
          >
            {t('customerLink')}
          </button>
        </>
      ) : (
        <>
          <Button onClick={signInWithGoogle}>{t('google')}</Button>
          {phoneEnabled && (
            <>
              <p className="text-muted-foreground">{t('or')}</p>
              <PhoneSignIn />
            </>
          )}
          <button
            type="button"
            className="text-muted-foreground underline underline-offset-4"
            onClick={() => setStaff(true)}
          >
            {t('staffLink')}
          </button>
        </>
      )}
      {failed && (
        <p role="alert" className="text-destructive">
          {t('googleFailed')}
        </p>
      )}
      <Link href="/" className="underline underline-offset-4">
        {t('home')}
      </Link>
    </div>
  );
}
