import { describe, expect, it } from 'vitest';
import { needsProfileSetup } from './profile-setup';

const now = new Date('2026-12-15T10:00:00Z');
const customer = (over: Partial<{ role: string; name: string; createdAt: string }> = {}) => ({
  role: 'CUSTOMER',
  name: 'An',
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('needsProfileSetup', () => {
  it('welcomes an account created a minute ago', () => {
    expect(needsProfileSetup(customer({ createdAt: '2026-12-15T09:59:00Z' }), now, false)).toBe(
      true,
    );
  });
  it('leaves an old account with a real name alone', () => {
    expect(needsProfileSetup(customer(), now, false)).toBe(false);
  });
  it('keeps asking a phone account that still has the masked name', () => {
    expect(needsProfileSetup(customer({ name: '•••089' }), now, false)).toBe(true);
  });
  it('stops once the person skipped or saved', () => {
    expect(needsProfileSetup(customer({ createdAt: '2026-12-15T09:59:00Z' }), now, true)).toBe(
      false,
    );
    expect(needsProfileSetup(customer({ name: '•••089' }), now, true)).toBe(false);
  });
  it('never asks staff', () => {
    expect(needsProfileSetup(customer({ role: 'BAKER', name: '•••089' }), now, false)).toBe(false);
  });
});
