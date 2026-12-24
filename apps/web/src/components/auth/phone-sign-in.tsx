'use client';

import { Check, Send } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { authClient } from '@/services/auth-client';

type Failure = { code?: string; status: number };

const errorKeys = {
  INVALID_PHONE_NUMBER: 'badPhone',
  INVALID_OTP: 'wrongCode',
  OTP_NOT_FOUND: 'expiredCode',
  OTP_EXPIRED: 'expiredCode',
  TOO_MANY_ATTEMPTS: 'locked',
  OTP_LOCKED: 'locked',
  OTP_SEND_LIMIT: 'sendLimit',
} as const;

const errorKey = ({ code, status }: Failure) =>
  errorKeys[code as keyof typeof errorKeys] ?? (status === 429 ? 'tooMany' : 'otpFailed');

/** Two steps: ask for a code, then type it. The API normalises the number and applies the limits. */
export function PhoneSignIn({
  onVerified,
  canSend = true,
}: {
  /** What to do once the code is right. Without it the person goes to their own area. */
  onVerified?: () => Promise<void> | void;
  /** Lets a surrounding form hold the code back until its own fields are filled. */
  canSend?: boolean;
} = {}) {
  const t = useTranslations('auth');
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<ReturnType<typeof errorKey> | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<{ error: Failure | null }>, onSuccess?: () => void) {
    setBusy(true);
    setError(null);
    const { error: failure } = await action();
    setBusy(false);
    if (failure) setError(errorKey(failure));
    else onSuccess?.();
  }

  function sendCode(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend) return;
    return run(
      () => authClient.phoneNumber.sendOtp({ phoneNumber }),
      () => setCodeSent(true),
    );
  }

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get('code')).trim();
    return run(
      () => authClient.phoneNumber.verify({ phoneNumber, code }),
      () => (onVerified ? onVerified() : router.push('/after-login')),
    );
  }

  return (
    <div className="flex w-full flex-col gap-4 text-left">
      {codeSent ? (
        <form method="post" onSubmit={verify} className="flex flex-col gap-4">
          <p>{t('codeSentTo', { phone: phoneNumber })}</p>
          <label className="flex flex-col gap-1">
            {t('code')}
            <input
              key="code"
              className={fieldClass}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          </label>
          <Button type="submit" disabled={busy}>
            <Check aria-hidden="true" />
            {t('confirmCode')}
          </Button>
          <div className="flex justify-between">
            <Button
              type="button"
              variant="link"
              onClick={() => {
                setCodeSent(false);
                setError(null);
              }}
            >
              {t('changePhone')}
            </Button>
            <Button type="button" variant="link" disabled={busy} onClick={() => sendCode()}>
              {t('resend')}
            </Button>
          </div>
        </form>
      ) : (
        <form method="post" onSubmit={sendCode} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            {t('phone')}
            <input
              key="phone"
              className={fieldClass}
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="0901 234 567"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              required
            />
          </label>
          <Button type="submit" variant="secondary" disabled={busy || !canSend}>
            <Send aria-hidden="true" />
            {t('sendCode')}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
      <p className="text-muted-foreground text-sm">
        {t('demoCode')}{' '}
        <Link href="/dev/otp-inbox" target="_blank" className="underline underline-offset-4">
          {t('openInbox')}
        </Link>
      </p>
    </div>
  );
}
