'use client';

import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { authClient } from '@/services/auth-client';

export function StaffSignIn() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [error, setError] = useState<'wrongLogin' | 'tooMany' | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await authClient.signIn.email({
      email: String(form.get('email')),
      password: String(form.get('password')),
    });
    if (result.error) {
      setError(result.error.status === 429 ? 'tooMany' : 'wrongLogin');
      setBusy(false);
      return;
    }
    router.push('/after-login');
  }

  return (
    // method="post": if the script has not loaded yet, the password must not end up in the address.
    <form method="post" onSubmit={submit} className="flex flex-col gap-4 text-left">
      <label className="flex flex-col gap-1">
        {t('email')}
        <input className={fieldClass} type="email" name="email" autoComplete="username" required />
      </label>
      <label className="flex flex-col gap-1">
        {t('password')}
        <input
          className={fieldClass}
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        <LogIn aria-hidden="true" />
        {busy ? t('signingIn') : t('signIn')}
      </Button>
    </form>
  );
}
