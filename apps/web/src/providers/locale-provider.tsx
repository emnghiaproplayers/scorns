'use client';

import { messages } from '@scorns/i18n';
import type { Locale } from '@scorns/shared/locales';
import { useRouter } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
  useTransition,
} from 'react';
import { LOCALE_COOKIE } from '@/utils/locale-cookie';

const oneYear = 60 * 60 * 24 * 365;
const ChangeLocale = createContext<(locale: Locale) => void>(() => {});

/** Switches the language of the page being looked at, without a reload or a new address. */
export function useChangeLocale() {
  return useContext(ChangeLocale);
}

/**
 * Both languages live in the browser, so the text swaps at once. The server is told in the
 * background (a soft refresh) so text drawn on the server follows too.
 */
export function LocaleProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const router = useRouter();
  const [locale, setLocale] = useState(initial);
  const [, startTransition] = useTransition();

  useEffect(() => setLocale(initial), [initial]);

  function change(next: Locale) {
    // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser yet.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${oneYear}; samesite=lax`;
    document.documentElement.lang = next;
    setLocale(next);
    startTransition(() => router.refresh());
  }

  return (
    <ChangeLocale.Provider value={change}>
      <NextIntlClientProvider
        locale={locale}
        messages={messages[locale]}
        timeZone="Asia/Ho_Chi_Minh"
      >
        {children}
      </NextIntlClientProvider>
    </ChangeLocale.Provider>
  );
}
