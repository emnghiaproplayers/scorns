import { describe, expect, it } from 'vitest';
import { staffChangeProblem } from './staff';

const admin = { id: 'a', role: 'ADMIN', locked: false };

describe('staffChangeProblem', () => {
  it('refuses changing yourself', () => {
    expect(
      staffChangeProblem({
        actorId: 'a',
        target: admin,
        change: { locked: true },
        activeAdmins: 2,
      }),
    ).toBe('SELF_CHANGE');
  });

  it('keeps one admin who can sign in', () => {
    for (const change of [{ locked: true }, { role: 'BAKER' }]) {
      expect(staffChangeProblem({ actorId: 'b', target: admin, change, activeAdmins: 1 })).toBe(
        'LAST_ADMIN',
      );
    }
  });

  it('allows the rest, and a change that changes nothing', () => {
    expect(
      staffChangeProblem({
        actorId: 'b',
        target: admin,
        change: { locked: true },
        activeAdmins: 2,
      }),
    ).toBeNull();
    expect(
      staffChangeProblem({
        actorId: 'a',
        target: admin,
        change: { role: 'ADMIN' },
        activeAdmins: 1,
      }),
    ).toBeNull();
  });
});
