# 30 · Sequence: the counter handles an order (step 2.7)

Use case "Run the order board" (screens A03 `/admin/orders` and A04 `/admin/orders/[code]`). Counter
staff and the admin see today's paid orders as columns (Paid, Preparing, Ready, Done today). When a
customer's payment arrives the API pushes an event to the staff room, the new order appears and the bell
rings. Every step is one action (`PREPARE`, `READY`, `PICKUP`, `NO_SHOW`) that maps to exactly one legal
move of `transitionOrder()`; the database change is conditional on the status the person saw, so two
people pressing the same button cannot both win. Handing over turns the held portions into sold ones; a
no-show gives them back. Authorization is checked in the API (`requireRole`), never only in the page.

```mermaid
sequenceDiagram
  autonumber
  actor K as Customer
  actor S as Counter staff
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io

  S->>W: Open /admin/orders
  W->>A: GET /api/admin/orders
  A->>A: requireRole ADMIN or COUNTER_STAFF (403 otherwise)
  A->>D: Orders PAID, PREPARING, READY + finished today
  A-->>W: Orders and a socket token (valid 1 hour)
  W->>R: staff:watch with the token
  R->>R: Check signature and expiry, join room staff:orders

  K->>A: Bank transfer arrives (webhook, diagram 08)
  A->>D: Order PAID (one transaction)
  A-)R: After commit: staff:orders-changed (fresh)
  R-)W: staff:orders-changed
  W->>A: GET /api/admin/orders (refresh)
  W-->>S: New card in "Paid" and a bell

  S->>W: Press "Start preparing"
  W->>A: POST /api/admin/orders/:code/action PREPARE
  A->>A: Map action to a step, transitionOrder(PAID, PREPARING)
  alt step not allowed from this status
    A-->>W: 409 INVALID_TRANSITION (nothing changed)
  else allowed
    A->>D: UPDATE order SET PREPARING WHERE code AND status = PAID
    alt row changed
      A->>D: Insert status history with the staff member
      A-)R: After commit: staff:orders-changed
      A-->>W: 200 order with history
    else someone pressed first
      A-->>W: 409 INVALID_TRANSITION
    end
  end

  S->>W: Mark ready, then type the pickup code when the customer arrives
  W->>A: POST .../action READY, then PICKUP
  A->>D: READY then PICKED_UP
  A->>D: bake_batch reserved_qty minus n, sold_qty plus n
  A-)R: staff:orders-changed
  S->>W: Press "Print slip"
  W-->>S: Browser print dialog (CSS print hides the controls)
```

## Notes

- `NO_SHOW` (from `READY`) lowers `reserved_qty` so the portions return to the batch.
- The pickup code is the 6-character order code. A wrong code or an order that is not `READY` is told
  to the staff member on the board and nothing changes.
- The socket token carries its own expiry and is checked when the socket joins the room. Clients only
  listen; they never change anything over the socket.
- Cancelling is not a counter action: after payment there is no arrow to `CANCELLED` (diagram 11).
