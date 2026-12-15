# 25 · Sequence: profile setup after sign-up (step 1.7)

Use case "Sign in" and "Manage my account". A new customer is offered a page for a name and a language
right after signing in; "Later" skips it. The same form lives on `/account` for later edits. The rule is
`needsProfileSetup` in `packages/domain`; the API route is `PATCH /me`.

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL

  C->>W: Finish sign-in (Google or phone code)
  W-->>C: Open /after-login
  W->>A: GET /api/me
  A-->>W: Role, name, createdAt
  alt new account, or a phone account that still has the masked name, and not skipped
    W-->>C: Open /welcome
    alt Save
      C->>W: Name and language
      W->>A: PATCH /api/me
      A->>D: Update name and locale (role and phone are never accepted)
      A-->>W: 200 the person as saved
      W-->>C: Remember it, swap the language, go to /
    else Later
      C->>W: Press "Later"
      W-->>C: Remember it in a cookie, go to /
    end
  else already set up, skipped, or staff
    W-->>C: Go to the area of the role
  end
  Note over C,W: /account shows the same form. A visitor without a session is sent to /login.
```

## Decision: who is "new"

```mermaid
flowchart TD
  A[Signed in] --> B{Customer?}
  B -- no --> Z[Go to the role's area]
  B -- yes --> C{Saved or skipped in this browser?}
  C -- yes --> Z
  C -- no --> D{Name is the masked phone, or account is under 10 minutes old?}
  D -- yes --> W[Show /welcome]
  D -- no --> Z
```
