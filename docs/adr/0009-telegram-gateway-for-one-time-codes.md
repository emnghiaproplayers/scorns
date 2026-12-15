# 0009 · One-time codes on Telegram, not SMS
- Status: Accepted
- Date: 2026-12-15

## Context
Step 1.4 delivers phone sign-in codes to a demo inbox. The developer wants them on a real phone, and every
external service must be free. SMS to Vietnam is not: Firebase needs a billing account with a card (ten
free messages a day, then 0.13 USD each), an SMS gateway on one's own SIM needs an Android phone, and free
trials only reach one's own number for a limited time.

## Decision
Keep Better Auth's codes and limits, and deliver the codes of listed numbers through Telegram Gateway, which
is free for the account owner's own number. All other numbers, and any delivery failure, use the dev inbox.

## Consequences
- + No card and no new library; a real SMS provider would be one more `OtpSender`.
- + Code length, expiry, send limit and lock stay ours.
- - Not SMS: the code arrives in the Telegram app, and only free for one number.
- - The phone number and the code go to Telegram.

## Alternatives considered
- Firebase Phone Auth: real SMS to any number, but needs a payment card and replaces our limits.
- SMSGate on an Android phone: no Android phone available.
- Infobip or Twilio trial: expires, and Twilio trials cannot send our own message text.
