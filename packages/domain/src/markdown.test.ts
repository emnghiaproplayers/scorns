import { describe, expect, it } from 'vitest';
import { plainText, toggleBullets, upperSelection, wrapSelection } from './markdown';

describe('plainText', () => {
  it('drops the markup and keeps the words', () => {
    expect(plainText('Bơ **thật**, *ủ lâu*\n- một\n- hai')).toBe('Bơ thật, ủ lâu một hai');
  });
});

describe('wrapSelection', () => {
  it('wraps the selected words', () => {
    expect(wrapSelection('bánh ngon', 5, 9, '**')).toEqual({
      text: 'bánh **ngon**',
      start: 7,
      end: 11,
    });
  });
  it('leaves the caret between two markers when nothing is selected', () => {
    expect(wrapSelection('ab', 1, 1, '*')).toEqual({ text: 'a**b', start: 2, end: 2 });
  });
});

describe('toggleBullets', () => {
  it('bullets every line touched by the selection', () => {
    expect(toggleBullets('một\nhai\nba', 2, 5).text).toBe('- một\n- hai\nba');
  });
  it('takes the bullets off again', () => {
    expect(toggleBullets('- một\n- hai', 0, 11).text).toBe('một\nhai');
  });
});

describe('upperSelection', () => {
  it('capitalises Vietnamese letters', () => {
    expect(upperSelection('bơ thật', 0, 7).text).toBe('BƠ THẬT');
  });
});
