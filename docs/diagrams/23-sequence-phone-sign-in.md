# 23 · Sign in with a phone number (step 1.4)

Use cases "Sign in with Gmail / phone" and "Verify phone by OTP" (`06-use-cases.md`). No free SMS
exists. The developer's own number can get its codes on Telegram (ADR-0009); every other code goes to `/dev/otp-inbox` on demo deployments (`DEMO_MODE=true`). On a developer
machine anyone may read the inbox; on a public address only the signed-in admin may.

## Send and check a code

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Web (Next.js)
  participant B as API with Better Auth
  participant O as OtpSender
  participant T as Telegram Gateway
  participant D as PostgreSQL

  C->>W: Type the phone number
  W->>B: POST /api/auth/phone-number/send-otp (via proxy)
  B->>B: Normalise to +84 and check the send limit
  alt over 3 codes in 10 minutes, or locked
    B-->>W: 429
  else allowed
    B->>D: Store the code for 5 minutes
    B->>O: Send the code
    alt number is listed for Telegram
      O->>T: sendVerificationMessage with our code
      T-->>C: Message in the Telegram app
    else other number, or Telegram fails
      O->>O: Keep it for /dev/otp-inbox, log a masked number
    end
    B-->>W: 200
  end
  C->>W: Type the 6-digit code
  W->>B: POST /api/auth/phone-number/verify
  B->>D: Count the guess before checking it
  alt locked
    B-->>W: 429 OTP_LOCKED
  else wrong or expired code
    B-->>W: 400
  else correct code
    B->>D: Clear the counter, find or create the customer, create a session
    B-->>W: 200 and an httpOnly session cookie
    W-->>C: Signed in
  end
```

## Limits of one phone number

```mermaid
stateDiagram-v2
  [*] --> Open
  Open --> Open: send a code (up to 3 in 10 min)
  Open --> SendLimit: 4th request
  SendLimit --> Open: 10 min since the oldest code
  Open --> Locked: 5th guess without success
  Locked --> Open: after 15 min
  Open --> [*]: correct code
```
