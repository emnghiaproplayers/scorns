import { describe, expect, it } from 'vitest';
import { formatVnTime, fromVnLocal, vnDateKey, vnDayRange } from './time';

describe('Vietnam time', () => {
  it('shows a UTC instant on the Vietnam clock', () => {
    expect(formatVnTime(new Date('2026-12-16T08:30:00Z'))).toBe('15:30');
    expect(formatVnTime(new Date('2026-12-16T17:05:00Z'))).toBe('00:05');
  });

  it('bounds the Vietnam day, which starts at 17:00 UTC the day before', () => {
    const { start, end } = vnDayRange(new Date('2026-12-16T08:30:00Z'));
    expect(start.toISOString()).toBe('2026-12-15T17:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-16T17:00:00.000Z');
  });

  it('puts late-evening UTC on the next Vietnam day', () => {
    expect(vnDateKey(new Date('2026-12-16T18:00:00Z'))).toBe('2026-12-17');
    const { start } = vnDayRange(new Date('2026-12-16T18:00:00Z'));
    expect(start.toISOString()).toBe('2026-12-16T17:00:00.000Z');
  });

  it('turns a Vietnam wall-clock time into the right instant', () => {
    expect(fromVnLocal('2026-12-16', '15:30')?.toISOString()).toBe('2026-12-16T08:30:00.000Z');
    expect(fromVnLocal('2026-12-16', '05:00')?.toISOString()).toBe('2026-12-15T22:00:00.000Z');
  });

  it('refuses malformed or impossible input', () => {
    expect(fromVnLocal('16/12/2026', '15:30')).toBeNull();
    expect(fromVnLocal('2026-12-16', '25:00')).toBeNull();
    expect(fromVnLocal('2026-13-01', '10:00')).toBeNull();
  });
});
