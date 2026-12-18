import { timingSafeEqual } from 'node:crypto';

/** Compares two secrets without leaking, through timing, how much of the guess was right. */
export function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
