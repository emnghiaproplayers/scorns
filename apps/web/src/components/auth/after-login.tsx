'use client';

import { homePathForRole } from '@scorns/domain/roles';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { fetchMe } from '@/lib/me';

/** Every sign-in method ends here; the role decides where the person goes next. */
export function AfterLogin() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchMe().then(
      (me) => router.replace(me ? homePathForRole(me.role) : '/login'),
      () => setFailed(true),
    );
  }, [router]);

  return failed ? (
    <p role="alert" className="text-destructive">
      {t('otpFailed')}
    </p>
  ) : (
    <p className="text-muted-foreground">{t('loading')}</p>
  );
}
