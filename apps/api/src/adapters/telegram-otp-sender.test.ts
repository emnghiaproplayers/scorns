import { describe, expect, it, vi } from 'vitest';
import { createTelegramOtpSender, preferTelegram } from './telegram-otp-sender';

const own = '+84900000001';
const other = '+84900000002';
const answer = (body: unknown) => vi.fn(async () => Response.json(body));

describe('Telegram Gateway', () => {
  it('sends our own code with the token in a header', async () => {
    const request = answer({ ok: true });
    await createTelegramOtpSender({ token: 't0ken', ttlSeconds: 300, request })(own, '123456');

    const [url, init] = request.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain('t0ken');
    expect(init.headers).toMatchObject({ authorization: 'Bearer t0ken' });
    expect(JSON.parse(String(init.body))).toEqual({ phone_number: own, code: '123456', ttl: 300 });
  });

  it('reports the reason when the gateway refuses', async () => {
    const request = answer({ ok: false, error: 'ACCESS_TOKEN_INVALID' });
    const send = createTelegramOtpSender({ token: 't0ken', ttlSeconds: 300, request });
    await expect(send(own, '123456')).rejects.toThrow('ACCESS_TOKEN_INVALID');
  });
});

describe('choosing how to deliver a code', () => {
  const setUp = (telegram = vi.fn(async () => {})) => {
    const fallback = vi.fn(async () => {});
    const warn = vi.fn();
    const send = preferTelegram({ telegram, phoneNumbers: [own], fallback, warn });
    return { send, telegram, fallback, warn };
  };

  it('uses Telegram for a listed number only', async () => {
    const { send, telegram, fallback } = setUp();
    await send(own, '111111');
    await send(other, '222222');
    expect(telegram.mock.calls).toEqual([[own, '111111']]);
    expect(fallback.mock.calls).toEqual([[other, '222222']]);
  });

  it('keeps the code reachable when Telegram fails, without logging it', async () => {
    const { send, fallback, warn } = setUp(
      vi.fn(async () => {
        throw new Error('ACCESS_TOKEN_INVALID');
      }),
    );
    await send(own, '111111');
    expect(fallback).toHaveBeenCalledWith(own, '111111');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('111111');
    expect(JSON.stringify(warn.mock.calls)).not.toContain(own);
  });
});
