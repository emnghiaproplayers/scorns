import { hasPlaceholderName } from './phone';

/** How long after sign-up the welcome page is offered to every new account. */
export const WELCOME_WINDOW_MS = 10 * 60 * 1000;

type Person = { role: string; name: string; createdAt: string };

/**
 * Whether to send a customer to the welcome page right after signing in: a brand-new account, or a
 * phone account that still carries its placeholder name. Skipping (or saving) is remembered by the
 * browser, so the question is not asked again.
 */
export function needsProfileSetup(person: Person, now: Date, skipped: boolean): boolean {
  if (skipped || person.role !== 'CUSTOMER') return false;
  if (hasPlaceholderName(person.name)) return true;
  return now.getTime() - new Date(person.createdAt).getTime() < WELCOME_WINDOW_MS;
}
