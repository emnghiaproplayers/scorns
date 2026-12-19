# 31 · Sequence: a guest orders with a phone code (step 2.8)

Use case "Order without signing up" (screens C05 cart and `/orders/track`). A visitor who is not signed
in gives a name and a phone number in a dialog over the cart, confirms the one-time code, and the order
is placed. The code creates the account behind the scenes (Better Auth `signUpOnVerification`), so
ordering, payment and the counter board work exactly as for any customer and no schema changes. An
order is found again by its code **after** proving the same phone: the list of orders only ever holds
the signed-in person's own.

```mermaid
sequenceDiagram
  autonumber
  actor G as Guest
  participant W as Web (Next.js)
  participant A as API (Hono + Better Auth)
  participant D as PostgreSQL

  G->>W: Press "Hold portions" in the cart
  W->>A: POST /api/orders
  A-->>W: 401 not signed in
  W-->>G: Dialog: name and phone (no page change)
  G->>W: Name, phone, "Send code"
  W->>A: POST /api/auth/phone-number/send-otp
  A->>A: Send limits and lockout (OTP guard)
  A-->>G: Code (SMS in real life, demo inbox or Telegram here)
  G->>W: Type the code
  W->>A: POST /api/auth/phone-number/verify
  A->>D: Find or create the account, open a session
  A-->>W: 200 and session cookie
  W->>A: PATCH /api/me name (only if the name is still the placeholder)
  W->>A: POST /api/orders (same cart)
  A->>D: Hold portions and insert the order (one transaction)
  A-->>W: 201 order
  W-->>G: Order page with the QR (diagram 08), in-app navigation

  Note over G,D: Later, on another day
  G->>W: /orders/track, type the order code
  W->>A: GET /api/orders
  alt not signed in
    W-->>G: Dialog: confirm the phone number
    W->>A: send-otp, then verify
  end
  W->>A: GET /api/orders
  A->>D: Orders of this user only
  A-->>W: List
  alt code is in the list
    W-->>G: Open that order
  else not this person's order
    W-->>G: "No such order on this number"
  end
```

## Notes

- The code alone never shows an order: the API filters by the signed-in user.
- A returning phone keeps the name it already has; only the placeholder name is replaced.
- There is no separate "guest" role: a later loyalty step (5.1) decides whether phone accounts earn points.
- Phone codes are offered only when `DEMO_MODE` or a sender is configured; otherwise the cart sends the
  visitor to the sign-in page as before.
- The browser test is `tests/e2e-web/tests/guest-checkout.spec.ts`.
