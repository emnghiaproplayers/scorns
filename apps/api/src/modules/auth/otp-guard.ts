// Better Auth sends and checks the codes; this plugin adds the shop's limits per phone number.
// The counters live in the verification table, so a restart does not forget them. They are read and
// written under an in-process lock, which is enough for one API instance.
import {
  clearAttempts,
  emptyOtpState,
  type OtpDecision,
  type OtpState,
  otpStateExpiry,
  reserveAttempt,
  reserveSend,
} from '@scorns/domain/otp-limits';
import { normalizeVnPhone } from '@scorns/domain/phone';
import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api';

type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];
type Store = HookContext['context']['internalAdapter'];

const SEND = '/phone-number/send-otp';
const VERIFY = '/phone-number/verify';
const identifier = (phoneNumber: string) => `otp-guard:${phoneNumber}`;

const queues = new Map<string, Promise<unknown>>();
/** Runs the tasks of one key one after another. */
function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const result = (queues.get(key) ?? Promise.resolve()).then(task, task);
  const settled = result.catch(() => {});
  queues.set(key, settled);
  void settled.then(() => {
    if (queues.get(key) === settled) queues.delete(key);
  });
  return result;
}

async function change(
  store: Store,
  phoneNumber: string,
  decide: (state: OtpState, now: number) => OtpDecision,
) {
  const key = identifier(phoneNumber);
  return withLock(key, async () => {
    const now = Date.now();
    const row = await store.findVerificationValue(key);
    const live = row && new Date(row.expiresAt).getTime() > now ? row : null;
    const decision = decide(live ? (JSON.parse(live.value) as OtpState) : emptyOtpState, now);
    if (!decision.allowed) return decision;

    const next = {
      value: JSON.stringify(decision.state),
      expiresAt: new Date(otpStateExpiry(decision.state, now)),
    };
    if (live) await store.updateVerificationByIdentifier(key, next);
    else {
      await store.deleteVerificationByIdentifier(key);
      await store.createVerificationValue({ identifier: key, ...next });
    }
    return decision;
  });
}

function refuse(decision: Extract<OtpDecision, { allowed: false }>): never {
  const locked = decision.reason === 'LOCKED';
  throw new APIError(
    'TOO_MANY_REQUESTS',
    {
      code: locked ? 'OTP_LOCKED' : 'OTP_SEND_LIMIT',
      message: locked ? 'Too many wrong codes. Try again later' : 'Too many codes. Try again later',
    },
    { 'Retry-After': String(Math.ceil(decision.retryAfterMs / 1000)) },
  );
}

/** The number in its stored form, or a 400. */
function phoneFrom(context: HookContext) {
  const value = context.body?.phoneNumber;
  const phoneNumber = typeof value === 'string' ? normalizeVnPhone(value) : null;
  if (!phoneNumber) {
    throw new APIError('BAD_REQUEST', {
      code: 'INVALID_PHONE_NUMBER',
      message: 'Not a Vietnamese mobile number',
    });
  }
  return phoneNumber;
}

export const otpGuard = () =>
  ({
    id: 'otp-guard',
    hooks: {
      before: [
        {
          matcher: (context) => context.path === SEND,
          handler: createAuthMiddleware(async (context) => {
            const phoneNumber = phoneFrom(context);
            const decision = await change(
              context.context.internalAdapter,
              phoneNumber,
              reserveSend,
            );
            if (!decision.allowed) refuse(decision);
            return { context: { body: { ...context.body, phoneNumber } } };
          }),
        },
        {
          matcher: (context) => context.path === VERIFY,
          handler: createAuthMiddleware(async (context) => {
            // A phone number only ever creates or opens its own account. Attaching one to a
            // password account would let a code replace the password.
            if (context.body?.updatePhoneNumber) {
              throw new APIError('BAD_REQUEST', {
                message: 'Changing the number is not supported',
              });
            }
            const phoneNumber = phoneFrom(context);
            const store = context.context.internalAdapter;
            const decision = await change(store, phoneNumber, reserveAttempt);
            if (!decision.allowed) refuse(decision);
            return { context: { body: { ...context.body, phoneNumber } } };
          }),
        },
      ],
      after: [
        {
          matcher: (context) => context.path === VERIFY,
          handler: createAuthMiddleware(async (context) => {
            if (isAPIError(context.context.returned)) return;
            await change(context.context.internalAdapter, context.body.phoneNumber, (state) => ({
              allowed: true,
              state: clearAttempts(state),
            }));
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
