'use client';

import { needsProfileSetup } from '@scorns/domain/profile-setup';
import { homePathForRole } from '@scorns/domain/roles';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { LoadingBlock } from '@/components/ui/skeleton';
import { fetchMe, welcomeDone } from '@/services/me';

/** Every sign-in method ends here; the role decides where the person goes next. */
export function AfterLogin() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchMe().then(
      (me) => {
        if (!me) return router.replace('/login');
        const welcome = needsProfileSetup(me, new Date(), welcomeDone());
        router.replace(welcome ? '/welcome' : homePathForRole(me.role));
      },
      () => setFailed(true),
    );
  }, [router]);

  return failed ? (
    <p role="alert" className="text-destructive">
      {t('otpFailed')}
    </p>
  ) : (
    <LoadingBlock label={t('loading')} />
  );
}
