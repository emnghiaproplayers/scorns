'use client';

import { messages } from '@scorns/i18n';
import { createApiClient } from '@scorns/shared/client';
import { otpInboxSchema } from '@scorns/shared/dev';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { useQuery } from '@tanstack/react-query';

const api = createApiClient('/api');
const t = messages[DEFAULT_LOCALE].otpInbox;
const time = new Intl.DateTimeFormat(DEFAULT_LOCALE, {
  timeStyle: 'medium',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function OtpList() {
  const inbox = useQuery({
    queryKey: ['otp-inbox'],
    queryFn: async () => {
      const response = await api.dev['otp-inbox'].$get();
      // 401 and 403 are answers, not failures: this demo shows the codes to the owner only.
      const status: number = response.status;
      if (status === 401 || status === 403) return null;
      if (!response.ok) throw new Error(`OTP inbox failed with ${status}`);
      return otpInboxSchema.parse(await response.json());
    },
    refetchInterval: 3000,
  });

  if (inbox.isPending) return <p aria-live="polite">{t.loading}</p>;
  if (inbox.isError) return <p className="text-destructive">{t.error}</p>;
  if (inbox.data === null) return <p role="alert">{t.ownerOnly}</p>;
  if (inbox.data.items.length === 0) return <p>{t.empty}</p>;

  return (
    <ul className="flex flex-col gap-2">
      {inbox.data.items.map((message) => (
        <li
          key={message.sentAt + message.phoneNumber}
          className="flex items-center justify-between gap-4 rounded-md border bg-card px-4 py-2"
        >
          <span className="tabular-nums">{message.phoneNumber}</span>
          <strong className="text-2xl tabular-nums tracking-widest">{message.code}</strong>
          <span className="text-muted-foreground text-sm">
            {time.format(new Date(message.sentAt))}
          </span>
        </li>
      ))}
    </ul>
  );
}
