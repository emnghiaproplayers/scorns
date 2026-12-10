import { describe, expect, it } from 'vitest';
import { type ColorToken, colors } from './colors';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: ColorToken, b: ColorToken): number {
  const [light = 0, dark = 0] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Every text/background pair the UI uses must meet WCAG AA for body text.
describe('text contrast', () => {
  it.each<[ColorToken, ColorToken]>([
    ['espresso', 'cream'],
    ['mocha', 'cream'],
    ['mocha', 'parchment'],
    ['cream', 'cocoa'],
    ['crust', 'cream'],
    ['espresso', 'mustard'],
    ['espresso', 'butter'],
    ['parchment', 'sage'],
    ['cream', 'brick'],
    ['parchment', 'dusty'],
    ['sage', 'parchment'],
    ['brick', 'parchment'],
  ])('%s on %s is at least 4.5:1', (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});
