# 10 · Sequences: Authentication

## 10.1 Guest checkout with phone OTP (dev/demo sender)

Planned flow for checkout. Signing in with a phone number is built: see
[23-sequence-phone-sign-in](23-sequence-phone-sign-in.md).

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','actorBkg':'#F6EEDC','actorBorder':'#6B4226','noteBkgColor':'#EBCB8B','noteTextColor':'#3B2A1E'}}}%%
sequenceDiagram
  autonumber
  actor G as Guest
  participant W as Web / App
  participant A as API (Better Auth + phoneNumber plugin)
  participant O as OtpSender adapter
  participant I as /dev/otp-inbox
  G->>W: Name + phone 0905xxxxxx
  W->>A: send OTP (normalised +84905xxxxxx)
  A->>A: rate limit 3 / 10 min / phone
  A->>O: send(phone, code)
  alt OTP_PROVIDER = dev
    O->>I: store code (visible only when DEMO_MODE=true)
  else OTP_PROVIDER = esms (future)
    O-->>G: real SMS
  end
  G->>W: enter 6-digit code
  W->>A: verify(phone, code)
  alt wrong 5 times
    A-->>W: 429 locked 15 min
  else correct
    A-->>W: verified-phone token (short-lived)
    W->>A: POST /orders with token
  end
```

## 10.2 Customer sign-in with Google on Expo

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant M as Expo app
  participant B as System browser
  participant A as API (Better Auth)
  participant Gg as Google
  C->>M: Tap "Continue with Google"
  M->>B: open auth URL (scheme scorns://)
  B->>A: /sign-in/social google
  A->>Gg: OAuth redirect
  Gg-->>A: code
  A-->>B: redirect scorns://auth-callback (session)
  B-->>M: deep link
  M->>M: store session in SecureStore
  M->>A: requests with session header
```

## 10.3 Web ↔ API cookies & realtime token

```mermaid
flowchart LR
  B["Browser on scorns.vercel.app"] -- "/api/* (same origin)" --> V["Vercel rewrites"]
  V --> R["Render API"]
  B -- "GET /api/realtime/token" --> V
  R -- "signed JWT (5 min)" --> B
  B -- "wss://api.onrender.com (auth: token)" --> S["Socket.io"]
```
