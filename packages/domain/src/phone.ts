// Vietnamese mobile numbers. One stored form (+84…) means one person cannot hold two accounts by
// typing the same number two ways.

/** "0901 234 567", "84901234567" or "+84901234567" become "+84901234567"; anything else is null. */
export function normalizeVnPhone(input: string): string | null {
  const compact = input.replace(/[\s.\-()]/g, '');
  const match = /^(?:\+84|84|0)([35789]\d{8})$/.exec(compact);
  return match ? `+84${match[1]}` : null;
}

/** For logs: only the last three digits stay readable. */
export const maskPhone = (phone: string) => `•••${phone.slice(-3)}`;

/** A phone account starts with the masked number as its name (see `maskPhone`). */
export const hasPlaceholderName = (name: string) => name.startsWith('•••');
