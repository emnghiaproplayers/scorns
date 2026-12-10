import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors } from './colors';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

describe('theme.css', () => {
  it('declares exactly the colour tokens of colors.json', () => {
    const declared = Object.fromEntries(
      [...css.matchAll(/--color-([a-z]+): (#[0-9a-f]{6});/g)].map((match) => [match[1], match[2]]),
    );
    const expected = Object.fromEntries(
      Object.entries(colors).map(([name, hex]) => [name, hex.toLowerCase()]),
    );
    expect(declared).toEqual(expected);
  });
});
