'use client';

import { homePathForRole } from '@scorns/domain/roles';
import { IdCard, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PhoneSignIn } from '@/components/auth/phone-sign-in';
import { StaffSignIn } from '@/components/auth/staff-sign-in';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Tabs } from '@/components/ui/tabs';
import { authClient } from '@/services/auth-client';

/** The one sign-in page. Customers use Google or a phone; staff open the email form. */
export function CustomerSignIn({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('auth');
  const { data, isPending } = authClient.useSession();
  const [failed, setFailed] = useState(false);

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
    <div className="flex w-full flex-col items-center gap-4">
      {isPending ? (
        <LoadingBlock label={t('loading')} />
      ) : data ? (
        <>
          <p data-testid="signed-in">{t('signedInAs', { name: data.user.name })}</p>
          {/* Phone accounts only have a placeholder address. */}
          <p className="text-muted-foreground">{data.user.phoneNumber ?? data.user.email}</p>
          <Button asChild>
            <Link href={homePathForRole(role)}>{t('myArea')}</Link>
          </Button>
          <Button variant="outline" onClick={() => authClient.signOut()}>
            <LogOut aria-hidden="true" />
            {t('signOut')}
          </Button>
        </>
      ) : (
        <Tabs
          fill
          label={t('tabs')}
          items={[
            {
              value: 'customer',
              label: (
                <>
                  <User className="size-4" aria-hidden="true" />
                  {t('customerTab')}
                </>
              ),
              content: (
                <div className="flex flex-col items-center gap-4">
                  <Button variant="outline" className="w-full" onClick={signInWithGoogle}>
                    <span
                      aria-hidden="true"
                      className="inline-flex size-6 items-center justify-center rounded-full border font-heading text-base"
                    >
                      G
                    </span>
                    {t('google')}
                  </Button>
                  {phoneEnabled && (
                    <>
                      <p className="flex w-full items-center gap-3 text-muted-foreground text-sm before:flex-1 before:border-t before:border-dashed after:flex-1 after:border-t after:border-dashed">
                        {t('or')}
                      </p>
                      <PhoneSignIn />
                    </>
                  )}
                </div>
              ),
            },
            {
              // A tab of its own, so staff never hunt for a hidden link.
              value: 'staff',
              label: (
                <>
                  <IdCard className="size-4" aria-hidden="true" />
                  {t('staffLink')}
                </>
              ),
              content: (
                <div className="flex flex-col gap-4">
                  <h2 className="text-2xl">{t('staffTitle')}</h2>
                  <StaffSignIn />
                </div>
              ),
            },
          ]}
        />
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
