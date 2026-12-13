import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';
import { QueryProvider } from '@/components/query-provider';
import { CatalogList } from './catalog-list';

export default function CatalogPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-3xl">{messages[DEFAULT_LOCALE].catalog.title}</h1>
      <QueryProvider>
        <CatalogList />
      </QueryProvider>
    </main>
  );
}
