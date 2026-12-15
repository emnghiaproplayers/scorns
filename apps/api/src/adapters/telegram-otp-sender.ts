// Telegram Gateway delivers a code inside the Telegram app of the phone number's owner. Sending to
// the account owner's own number is free; any other number costs money, so only listed numbers go
// this way. https://core.telegram.org/gateway/api
import { maskPhone } from '@scorns/domain/phone';
import type { OtpSender } from './otp-sender';

const ENDPOINT = 'https://gatewayapi.telegram.org/sendVerificationMessage';

export function createTelegramOtpSender({
  token,
  ttlSeconds,
  request = fetch,
}: {
  token: string;
  ttlSeconds: number;
  request?: typeof fetch;
}): OtpSender {
  return async (phoneNumber, code) => {
    const response = await request(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ phone_number: phoneNumber, code, ttl: ttlSeconds }),
      signal: AbortSignal.timeout(5000),
    });
    const body = (await response.json()) as { ok?: boolean; error?: string };
    if (!body.ok) throw new Error(body.error ?? `Telegram Gateway answered ${response.status}`);
  };
}

/** Listed numbers get their code on Telegram; every other number, and any failure, uses `fallback`. */
export function preferTelegram({
  telegram,
  phoneNumbers,
  fallback,
  warn,
}: {
  telegram: OtpSender;
  phoneNumbers: readonly string[];
  fallback: OtpSender;
  warn: (entry: { phone: string; reason: string }, message: string) => void;
}): OtpSender {
  return async (phoneNumber, code) => {
    if (phoneNumbers.includes(phoneNumber)) {
      try {
        return await telegram(phoneNumber, code);
      } catch (error) {
        warn(
          {
            phone: maskPhone(phoneNumber),
            reason: error instanceof Error ? error.message : 'unknown',
          },
          'Telegram did not take the code, using the dev inbox',
        );
      }
    }
    await fallback(phoneNumber, code);
  };
}
