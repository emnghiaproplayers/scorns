'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { PhoneSignIn } from '@/components/auth/phone-sign-in';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

export function CustomerSignIn({ phoneEnabled }: { phoneEnabled: boolean }) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const { data, isPending } = authClient.useSession();
  const [failed, setFailed] = useState(false);

  async function signInWithGoogle() {
    setFailed(false);
    const back = `/${locale}/login`;
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: back,
      errorCallbackURL: back,
    });
    if (error) setFailed(true);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {isPending ? (
        <p className="text-muted-foreground">{t('loading')}</p>
      ) : data ? (
        <>
          <p data-testid="signed-in">{t('signedInAs', { name: data.user.name })}</p>
          {/* Phone accounts only have a placeholder address. */}
          <p className="text-muted-foreground">{data.user.phoneNumber ?? data.user.email}</p>
          <Button variant="outline" onClick={() => authClient.signOut()}>
            {t('signOut')}
          </Button>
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
        </>
      )}
      {failed && (
        <p role="alert" className="text-destructive">
          {t('googleFailed')}
        </p>
      )}
      <Link href={`/${locale}`} className="underline underline-offset-4">
        {t('home')}
      </Link>
    </div>
  );
}
