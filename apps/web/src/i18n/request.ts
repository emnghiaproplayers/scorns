import { messages } from '@scorns/i18n';
import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { readLocale } from '@/utils/locale-cookie';

// No language in the address: the language switch's cookie decides (default: Vietnamese).
export default getRequestConfig(async () => {
  const locale = readLocale((await cookies()).get('scorns-locale')?.value);
  return { locale, messages: messages[locale] };
});
