import { describe, expect, it } from 'vitest';
import {
  clearAttempts,
  emptyOtpState,
  OTP_RULES,
  type OtpDecision,
  type OtpState,
  reserveAttempt,
  reserveSend,
} from './otp-limits';

const start = 1_000_000;
const state = (decision: OtpDecision): OtpState => {
  if (!decision.allowed) throw new Error(decision.reason);
  return decision.state;
};
const repeat = (times: number, step: (value: OtpState) => OtpState, from = emptyOtpState) =>
  Array.from({ length: times }).reduce<OtpState>(step, from);

describe('sending codes', () => {
  const threeSends = repeat(3, (value) => state(reserveSend(value, start)));

  it('allows three in ten minutes and refuses the fourth', () => {
    expect(reserveSend(threeSends, start + 60_000)).toEqual({
      allowed: false,
      reason: 'SEND_LIMIT',
      retryAfterMs: OTP_RULES.sendWindowMs - 60_000,
    });
  });

  it('allows again once the window has passed', () => {
    expect(reserveSend(threeSends, start + OTP_RULES.sendWindowMs).allowed).toBe(true);
  });
});

describe('guessing codes', () => {
  const fiveGuesses = repeat(5, (value) => state(reserveAttempt(value, start)));

  it('locks the number for 15 minutes after five guesses, for guessing and sending', () => {
    expect(reserveAttempt(fiveGuesses, start + 1)).toMatchObject({ reason: 'LOCKED' });
    expect(reserveSend(fiveGuesses, start + 1)).toMatchObject({ reason: 'LOCKED' });
  });

  it('starts afresh after the lock', () => {
    const later = state(reserveAttempt(fiveGuesses, start + OTP_RULES.lockMs));
    expect(later).toMatchObject({ attempts: 1, lockedUntil: null });
  });

  it('starts afresh after a correct code', () => {
    expect(reserveAttempt(clearAttempts(fiveGuesses), start).allowed).toBe(true);
  });
});
