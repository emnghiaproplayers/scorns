import { randomBytes } from 'node:crypto';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDevOtpSender } from '../adapters/otp-sender';
import { createCurrentUser } from '../middleware/current-user';
import { createAuth } from './auth-service';

const site = 'http://localhost:3000';
const minutes = (count: number) => count * 60 * 1000;

// The real library with an in-memory database, so no Neon connection is needed.
function setUp({ withSender = true } = {}) {
  const logged: string[] = [];
  const sender = createDevOtpSender({
    ttlSeconds: 300,
    log: (entry, message) => logged.push(`${entry.phone} ${message}`),
  });
  const auth = createAuth({
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    secret: randomBytes(32).toString('hex'),
    baseURL: site,
    sendOtp: withSender ? sender.send : undefined,
  });
  const post = (path: string, body: unknown) =>
    auth.handler(
      new Request(`${site}/api/auth${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: site },
        body: JSON.stringify(body),
      }),
    );
  const send = (phoneNumber: string) => post('/phone-number/send-otp', { phoneNumber });
  const verify = (phoneNumber: string, code: string) =>
    post('/phone-number/verify', { phoneNumber, code });
  const lastCode = () => sender.inbox()[0]?.code ?? '';
  // Always six digits, never the code that was sent.
  const wrongCode = () => String((Number(lastCode()) + 1) % 1_000_000).padStart(6, '0');
  return { auth, post, send, verify, lastCode, wrongCode, sender, logged };
}

const codeOf = async (response: Response) => ((await response.json()) as { code?: string }).code;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('phone sign-in', () => {
  it('creates a customer from the first correct code and reuses the account', async () => {
    const { auth, send, verify, lastCode } = setUp();
    expect((await send('090 123 4567')).status).toBe(200);
    const first = await verify('0901234567', lastCode());
    expect(first.status).toBe(200);

    const cookie = first.headers
      .getSetCookie()
      .map((line) => line.split(';')[0])
      .join('; ');
    const me = await createCurrentUser(auth)(new Headers({ cookie }));
    expect(me).toMatchObject({ role: 'CUSTOMER', email: '84901234567@phone.scorns.invalid' });
    expect(me?.name).toBe('•••567');

    await send('+84901234567');
    const second = await verify('84901234567', lastCode());
    const { user } = (await second.json()) as { user: { id: string } };
    expect(user.id).toBe(me?.id);
  });

  it('never logs the code or the whole number', async () => {
    const { send, lastCode, logged } = setUp();
    await send('0901234567');
    expect(logged.join()).not.toContain(lastCode());
    expect(logged.join()).not.toContain('901234567');
  });

  it('refuses a number that is not a Vietnamese mobile', async () => {
    const { send, sender } = setUp();
    const response = await send('+12025550100');
    expect(response.status).toBe(400);
    expect(await codeOf(response)).toBe('INVALID_PHONE_NUMBER');
    expect(sender.inbox()).toEqual([]);
  });

  it('sends at most three codes in ten minutes', async () => {
    const { send } = setUp();
    for (let i = 0; i < 3; i += 1) expect((await send('0901234567')).status).toBe(200);

    const refused = await send('0901234567');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('600');
    expect(await codeOf(refused)).toBe('OTP_SEND_LIMIT');
    expect((await send('0907654321')).status).toBe(200);

    vi.advanceTimersByTime(minutes(10));
    expect((await send('0901234567')).status).toBe(200);
  });

  it('locks the number for 15 minutes after five wrong codes', async () => {
    const { send, verify, lastCode, wrongCode } = setUp();
    await send('0901234567');
    for (let i = 0; i < 5; i += 1) {
      expect((await verify('0901234567', wrongCode())).status).toBe(400);
    }

    // Even the right code and a new code are refused while locked.
    const locked = await verify('0901234567', lastCode());
    expect(locked.status).toBe(429);
    expect(await codeOf(locked)).toBe('OTP_LOCKED');
    expect(await codeOf(await send('0901234567'))).toBe('OTP_LOCKED');

    vi.advanceTimersByTime(minutes(15));
    await send('0901234567');
    expect((await verify('0901234567', lastCode())).status).toBe(200);
  });

  it('counts guesses that arrive at the same moment', async () => {
    const { send, verify, wrongCode } = setUp();
    await send('0901234567');
    const statuses = await Promise.all(
      Array.from({ length: 8 }, async () => (await verify('0901234567', wrongCode())).status),
    );
    expect(statuses.filter((status) => status === 429)).toHaveLength(3);
  });

  it('forgets wrong guesses after a correct code', async () => {
    const { send, verify, lastCode, wrongCode } = setUp();
    await send('0901234567');
    for (let i = 0; i < 4; i += 1) await verify('0901234567', wrongCode());
    expect((await verify('0901234567', lastCode())).status).toBe(200);

    await send('0901234567');
    for (let i = 0; i < 4; i += 1) {
      expect((await verify('0901234567', wrongCode())).status).toBe(400);
    }
  });

  it('refuses a code after five minutes', async () => {
    const { send, verify, lastCode } = setUp();
    await send('0901234567');
    const code = lastCode();
    vi.advanceTimersByTime(minutes(5) + 1000);
    expect((await verify('0901234567', code)).status).toBe(400);
  });

  it('will not attach a number to another account', async () => {
    const { post, send, lastCode } = setUp();
    await send('0901234567');
    const response = await post('/phone-number/verify', {
      phoneNumber: '0901234567',
      code: lastCode(),
      updatePhoneNumber: true,
    });
    expect(response.status).toBe(400);
  });

  it('keeps the password routes and, without a sender, the code routes closed', async () => {
    const open = setUp();
    for (const path of ['/sign-in/phone-number', '/phone-number/reset-password']) {
      expect((await open.post(path, {})).status).toBe(404);
    }
    const closed = setUp({ withSender: false });
    expect((await closed.send('0901234567')).status).toBe(404);
  });
});
