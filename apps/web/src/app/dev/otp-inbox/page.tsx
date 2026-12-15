import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { QueryProvider } from '@/components/query-provider';
import { OtpList } from './otp-list';

export default function OtpInboxPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-3xl">{messages[DEFAULT_LOCALE].otpInbox.title}</h1>
      <p className="text-muted-foreground">{messages[DEFAULT_LOCALE].otpInbox.note}</p>
      <QueryProvider>
        <OtpList />
      </QueryProvider>
    </main>
  );
}
