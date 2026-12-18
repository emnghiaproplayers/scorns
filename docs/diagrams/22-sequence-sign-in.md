# 22 · Sequence: sign in and roles (step 1.3)

Use cases "Sign in" and "Manage orders/products (staff)" (`06-use-cases.md`). The browser only talks to
the website; `/api/auth/*` is forwarded to the API, so the session cookie belongs to the website.

## Staff: email and password

```mermaid
sequenceDiagram
  autonumber
  actor S as Staff
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant B as Better Auth
  participant D as PostgreSQL

  S->>W: Open "I am staff" on /login and submit
  W->>A: POST /api/auth/sign-in/email (via proxy)
  A->>B: Forward the request
  B->>D: Read the user and password hash
  alt wrong email or password
    B-->>W: 401
    W-->>S: Show the error
  else correct
    B->>D: Create a session
    B-->>W: 200 and an httpOnly session cookie
    W->>A: GET /api/admin/me
    A->>B: Read the session from the cookie
    B-->>A: User and role
    alt role is CUSTOMER
      A-->>W: 403 FORBIDDEN
    else staff role
      A-->>W: 200 name and role
      W-->>S: Back office
    end
  end
```

## Customer: Google

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Web (Next.js)
  participant B as API with Better Auth
  participant G as Google
  participant D as PostgreSQL

  C->>W: Press "Sign in with Google"
  W->>B: POST /api/auth/sign-in/social (via proxy)
  B-->>W: Google address with a one-time state
  W->>G: Open the Google consent page
  C->>G: Choose an account
  G-->>B: Redirect to /api/auth/callback/google with a code
  B->>G: Exchange the code for the profile
  B->>D: Find or create the user (role CUSTOMER) and a session
  B-->>W: Session cookie, back to /after-login
  W-->>C: Go to the area for the role (customer: shop)
```

## One page, the role decides (step 1.6b)

Every method ends on `/after-login`, which asks `GET /api/me` and sends the person to the area of their
role (`homePathForRole` in `packages/domain`). The API still guards each area.

```mermaid
sequenceDiagram
  autonumber
  actor U as Person
  participant W as Web (Next.js)
  participant A as API (Hono)

  U->>W: Sign in on /login (Google, phone or staff form)
  W-->>U: Open /after-login
  W->>A: GET /api/me
  alt no session
    A-->>W: 401
    W-->>U: Back to /login
  else CUSTOMER
    A-->>W: 200 role CUSTOMER
    W-->>U: Shop (/)
  else ADMIN, COUNTER_STAFF, BAKER or SHIPPER
    A-->>W: 200 with the role
    W-->>U: Back office (/admin)
  end
  Note over U,W: A customer who opens /admin is sent to /, an anonymous visitor to /login
```
