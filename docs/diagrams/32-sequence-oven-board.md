# 32 · Sequence: the live oven board (step 3.1)

Use case "Watch the oven" (screen W04 `/oven`). Anyone sees today's batches with the portions still
free. When somebody else holds portions, a hold runs out or the kitchen changes a batch, every open
board changes within a second without a reload. The API announces **after** the change is saved; the
socket only tells, it never changes anything. The room is public: the event carries a batch id, a
number and a status, nothing about people.

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io
  actor O as Another customer or the kitchen

  V->>W: Open /oven
  W->>A: GET /api/oven (never cached)
  A->>D: Expire holds that ran out
  A->>D: Today's batches of the store
  A-->>W: branchId and batches with free portions
  W->>R: oven:watch { branchId }
  R->>R: Join branch:{id}:oven

  O->>A: Hold, plan, start, take out, no-show
  A->>D: Conditional UPDATE in a transaction
  D-->>A: Committed
  A->>D: Read the stock of the touched batches
  A-)R: oven:batch-updated { batchId, available, status }
  R-)W: oven:batch-updated
  alt batch already on the board
    W-->>V: Number changes in place
  else new or cancelled batch
    W->>A: GET /api/oven again
  end

  Note over W,R: After a reconnect the page joins again and reads the board again,<br/>so nothing missed stays wrong. Polling every 30 s is the fallback.
```

## Notes

- Announced after: a new order, an expired hold, a late payment that takes portions again, a counter
  step, and every change made on the bake screen.
- A failed announcement only logs: the change itself is already saved.
- The browser test (`tests/e2e-web/tests/oven.spec.ts`) uses two browsers and allows one second.
