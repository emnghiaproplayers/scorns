import { describe, expect, it } from 'vitest';
import { maskPhone, normalizeVnPhone } from './phone';

describe('normalizeVnPhone', () => {
  it.each(['0901234567', '+84901234567', '84901234567', '090 123 45 67', '090.123.4567'])(
    'reads %s as the same number',
    (input) => expect(normalizeVnPhone(input)).toBe('+84901234567'),
  );

  it.each(['', '090123456', '09012345678', '0123456789', '+1 202 555 0100', '090a234567'])(
    'refuses "%s"',
    (input) => expect(normalizeVnPhone(input)).toBeNull(),
  );

  it('keeps only three digits for logs', () => {
    expect(maskPhone('+84901234567')).toBe('•••567');
  });
});
