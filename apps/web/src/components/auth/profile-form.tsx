'use client';

import { hasPlaceholderName } from '@scorns/domain/phone';
import { LOCALES, type Locale } from '@scorns/shared/locales';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { LoadingBlock } from '@/components/ui/skeleton';
import { useChangeLocale } from '@/providers/locale-provider';
import { authClient } from '@/services/auth-client';
import { fetchMe, rememberWelcomeDone, saveProfile } from '@/services/me';

const languageNames: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };

/** The welcome page asks once, after sign-up; the account page is the same form to edit later. */
export function ProfileForm({ variant }: { variant: 'welcome' | 'account' }) {
  const t = useTranslations('profile');
  const auth = useTranslations('auth');
  const router = useRouter();
  const current = useLocale() as Locale;
  const changeLocale = useChangeLocale();
  const me = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed' | 'noName'>('idle');
  const [name, setName] = useState('');
  const [language, setLanguage] = useState<Locale>(current);
  const user = me.data;

  // Not signed in: the one sign-in page.
  useEffect(() => {
    if (me.isSuccess && !user) router.replace('/login');
  }, [me.isSuccess, user, router]);

  // Start from the saved name, but never from the masked placeholder a phone account begins with.
  useEffect(() => {
    if (user) setName(hasPlaceholderName(user.name) ? '' : user.name);
  }, [user]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return setState('noName');
    setState('saving');
    try {
      await saveProfile({ name, locale: language });
    } catch {
      return setState('failed');
    }
    rememberWelcomeDone();
    // The name shown elsewhere comes from the session, so ask for a fresh one.
    authClient.$store.notify('$sessionSignal');
    changeLocale(language);
    if (variant === 'welcome') router.push('/');
    else {
      setState('saved');
      await me.refetch();
    }
  }

  function later() {
    rememberWelcomeDone();
    router.push('/');
  }

  if (me.isPending || !user) return <LoadingBlock label={auth('loading')} />;

  return (
    <form onSubmit={save} className="flex flex-col gap-5 text-left">
      {variant === 'account' && (
        <p className="text-muted-foreground">
          {t('contact')}: {user.phoneNumber ?? user.email}
        </p>
      )}
      <label className="flex flex-col gap-1">
        {t('name')}
        <input
          className={fieldClass}
          name="name"
          value={name}
          maxLength={60}
          autoComplete="name"
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">{t('language')}</legend>
        <div className="flex gap-2">
          {LOCALES.map((code) => (
            <Button
              key={code}
              type="button"
              variant={language === code ? 'default' : 'outline'}
              aria-pressed={language === code}
              lang={code}
              onClick={() => setLanguage(code)}
            >
              {languageNames[code]}
            </Button>
          ))}
        </div>
      </fieldset>
      {state === 'noName' && (
        <p role="alert" className="text-destructive">
          {t('nameRequired')}
        </p>
      )}
      {state === 'failed' && (
        <p role="alert" className="text-destructive">
          {t('saveFailed')}
        </p>
      )}
      {state === 'saved' && <p role="status">{t('saved')}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={state === 'saving'}>
          <Check aria-hidden="true" />
          {t('save')}
        </Button>
        {variant === 'welcome' ? (
          <Button type="button" variant="outline" onClick={later}>
            {t('later')}
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href="/">{auth('home')}</Link>
          </Button>
        )}
      </div>
    </form>
  );
}
