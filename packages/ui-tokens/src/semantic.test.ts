import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import semantic from './semantic.json';

const css = readFileSync(new URL('./semantic.css', import.meta.url), 'utf8');
type Theme = keyof typeof semantic;
type Token = keyof (typeof semantic)['light'];
const themes: Theme[] = ['light', 'dark'];

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Every text/background pair the UI uses must meet WCAG AA for body text, in both themes.
const pairs: [Token, Token][] = [
  ['foreground', 'background'],
  ['foreground', 'card'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['destructive-foreground', 'destructive'],
  ['success', 'card'],
  ['card', 'success'],
  ['info', 'card'],
  ['card', 'info'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-muted', 'sidebar'],
  ['sidebar-active-foreground', 'sidebar-active'],
];

describe.each(themes)('%s theme', (theme) => {
  it.each(pairs)('%s on %s is at least 4.5:1', (text, background) => {
    expect(contrast(semantic[theme][text], semantic[theme][background])).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('is declared in semantic.css as in semantic.json', () => {
    const selector = theme === 'light' ? ':root' : '[data-theme="dark"]';
    const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0] ?? '';
    const declared = Object.fromEntries(
      [...block.matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1], match[2]]),
    );
    const expected = Object.fromEntries(
      Object.entries(semantic[theme]).map(([name, hex]) => [name, hex.toLowerCase()]),
    );
    expect(declared).toEqual(expected);
  });
});
