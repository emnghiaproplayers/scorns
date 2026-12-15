// Sending one-time codes. No free SMS exists: codes are kept in memory for /dev/otp-inbox, and the
// developer's own number can get them on Telegram (telegram-otp-sender.ts).
import { maskPhone } from '@scorns/domain/phone';
import type { OtpMessage } from '@scorns/shared/dev';

export type OtpSender = (phoneNumber: string, code: string) => Promise<void>;

const KEPT = 20;

export function createDevOtpSender({
  ttlSeconds,
  log,
}: {
  ttlSeconds: number;
  log: (entry: { phone: string }, message: string) => void;
}) {
  let messages: OtpMessage[] = [];

  const send: OtpSender = async (phoneNumber, code) => {
    const sentAt = new Date();
    const expiresAt = new Date(sentAt.getTime() + ttlSeconds * 1000);
    messages = [
      { phoneNumber, code, sentAt: sentAt.toISOString(), expiresAt: expiresAt.toISOString() },
      ...messages,
    ].slice(0, KEPT);
    // Never the code itself: logs are kept by the hosting platform.
    log({ phone: maskPhone(phoneNumber) }, 'one-time code is in the dev inbox');
  };

  /** Codes that still work, newest first. */
  const inbox = () => messages.filter((message) => Date.parse(message.expiresAt) > Date.now());

  return { send, inbox };
}
