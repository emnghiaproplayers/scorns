// How often one phone number may ask for a sign-in code and guess it. Pure: the caller passes the
// time and stores the state.

export const OTP_RULES = {
  codeLength: 6,
  codeTtlSeconds: 5 * 60,
  maxSends: 3,
  sendWindowMs: 10 * 60 * 1000,
  maxAttempts: 5,
  lockMs: 15 * 60 * 1000,
} as const;

export type OtpState = {
  /** When codes were sent, inside the window. */
  sentAt: number[];
  /** Guesses since the last successful sign-in. */
  attempts: number;
  lastAttemptAt: number | null;
  lockedUntil: number | null;
};

export const emptyOtpState: OtpState = {
  sentAt: [],
  attempts: 0,
  lastAttemptAt: null,
  lockedUntil: null,
};

export type OtpDecision =
  | { allowed: true; state: OtpState }
  | { allowed: false; reason: 'LOCKED' | 'SEND_LIMIT'; retryAfterMs: number };

const locked = (state: OtpState, now: number): OtpDecision | null =>
  state.lockedUntil !== null && state.lockedUntil > now
    ? { allowed: false, reason: 'LOCKED', retryAfterMs: state.lockedUntil - now }
    : null;

/** Drops whatever is too old to count. */
function current(state: OtpState, now: number): OtpState {
  const stale =
    (state.lockedUntil !== null && state.lockedUntil <= now) ||
    (state.lastAttemptAt !== null && now - state.lastAttemptAt >= OTP_RULES.lockMs);
  return {
    sentAt: state.sentAt.filter((at) => now - at < OTP_RULES.sendWindowMs),
    attempts: stale ? 0 : state.attempts,
    lastAttemptAt: stale ? null : state.lastAttemptAt,
    lockedUntil: stale ? null : state.lockedUntil,
  };
}

export function reserveSend(state: OtpState, now: number): OtpDecision {
  const blocked = locked(state, now);
  if (blocked) return blocked;
  const next = current(state, now);
  const [oldest] = next.sentAt;
  if (oldest !== undefined && next.sentAt.length >= OTP_RULES.maxSends) {
    return {
      allowed: false,
      reason: 'SEND_LIMIT',
      retryAfterMs: oldest + OTP_RULES.sendWindowMs - now,
    };
  }
  return { allowed: true, state: { ...next, sentAt: [...next.sentAt, now] } };
}

/**
 * Counts a guess before the code is checked, so guesses sent at the same moment cannot slip past the
 * limit. The last allowed guess starts the lock; a correct code lifts it again (`clearAttempts`).
 */
export function reserveAttempt(state: OtpState, now: number): OtpDecision {
  const blocked = locked(state, now);
  if (blocked) return blocked;
  const next = current(state, now);
  const attempts = next.attempts + 1;
  return {
    allowed: true,
    state: {
      ...next,
      attempts,
      lastAttemptAt: now,
      lockedUntil: attempts >= OTP_RULES.maxAttempts ? now + OTP_RULES.lockMs : null,
    },
  };
}

export const clearAttempts = (state: OtpState): OtpState => ({
  ...state,
  attempts: 0,
  lastAttemptAt: null,
  lockedUntil: null,
});

/** After this moment the stored state no longer matters and may be deleted. */
export const otpStateExpiry = (state: OtpState, now: number) =>
  Math.max(
    now,
    state.lockedUntil ?? 0,
    (state.lastAttemptAt ?? 0) + OTP_RULES.lockMs,
    (state.sentAt.at(-1) ?? 0) + OTP_RULES.sendWindowMs,
  );
