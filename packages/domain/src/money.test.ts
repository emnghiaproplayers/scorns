import { describe, expect, it } from 'vitest';
import { formatVnd } from './money';

const normalize = (value: string) => value.replace(/\s/g, ' ');

describe('formatVnd', () => {
  it.each([
    [0, '0 ₫'],
    [45000, '45.000 ₫'],
    [1250000, '1.250.000 ₫'],
  ])('formats %i VND', (amount, expected) => {
    expect(normalize(formatVnd(amount))).toBe(expected);
  });

  it('rejects fractional amounts', () => {
    expect(() => formatVnd(100.5)).toThrow(RangeError);
  });
});
