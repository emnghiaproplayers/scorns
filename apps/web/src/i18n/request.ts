import { messages } from '@scorns/i18n';
import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { readLocale } from '@/utils/locale-cookie';

// No language in the address: the language switch's cookie decides (default: English).
export default getRequestConfig(async () => {
  const locale = readLocale((await cookies()).get('scorns-locale')?.value);
  // The shop's clock, so server and browser never disagree about a date.
  return { locale, messages: messages[locale], timeZone: 'Asia/Ho_Chi_Minh' };
});
