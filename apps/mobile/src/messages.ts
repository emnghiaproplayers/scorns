import { messages } from '@scorns/i18n';
import { DEFAULT_LOCALE } from '@scorns/shared/locales';

/** Language switching arrives with plan step 1.6; until then the app shows the default locale. */
export const t = messages[DEFAULT_LOCALE];
