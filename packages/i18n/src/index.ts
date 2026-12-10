import type { Locale } from '@scorns/shared/locales';
import en from '../messages/en.json';
import vi from '../messages/vi.json';

export type Messages = typeof vi;

export const messages: Record<Locale, Messages> = { vi, en };
