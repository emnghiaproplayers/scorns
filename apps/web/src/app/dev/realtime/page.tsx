import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { PingPanel } from './ping-panel';

export default function RealtimePage() {
  const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-3xl">{messages[DEFAULT_LOCALE].realtime.title}</h1>
      <PingPanel apiOrigin={apiOrigin} />
    </main>
  );
}
