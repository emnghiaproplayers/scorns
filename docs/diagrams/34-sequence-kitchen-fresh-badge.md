# 34 · Sequence: the kitchen screen and the "just out" badge (step 3.2)

Use case "Run the oven" (screen A06 `/admin/kitchen`) and "Watch the oven" (W04 `/oven`). A baker or the
admin sees today's batches as big cards: what is in the oven first, then what is next, finished ones
last. One big button moves a batch on: "Start baking", then "Out of the oven" (the real time is saved).
The customer board changes by itself: "Baking", then a mustard badge "Just out" for 30 minutes.
The clock on a card counts to the **planned time out**; a batch past its time turns red.

```mermaid
sequenceDiagram
  autonumber
  actor B as Baker
  participant K as Kitchen screen (browser)
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io
  actor C as Customer on /oven

  B->>K: Open /admin/kitchen
  K->>A: GET /api/admin/bakes?date=today (ADMIN or BAKER only)
  A-->>K: Batches with held and free portions
  K->>K: sortForKitchen: baking, then next by time, then finished
  K->>R: oven:watch (same room as the shop)

  B->>K: Press "Start baking"
  K->>A: POST /api/admin/bakes/:id/action START
  A->>D: UPDATE status = BAKING WHERE status = PLANNED
  A-)R: oven:batch-updated { status: BAKING }
  R-)C: Card turns to "Baking"

  B->>K: Press "Out of the oven"
  K->>A: POST /api/admin/bakes/:id/action OUT
  A->>D: UPDATE status = OUT, outAt = now WHERE status = BAKING
  A-)R: oven:batch-updated { status: OUT }
  R-)C: Status changed
  C->>A: GET /api/oven (the board reads itself again)
  A-->>C: Batch with outAt
  C->>C: isFreshlyOut(outAt, now) is true for 30 minutes
  C-->>C: Mustard badge "Just out"
  R-)K: Same event: the kitchen list refreshes
```

## Notes

- A second press that arrives too late gets 409 and the list refreshes (conditional UPDATE).
- Customers holding portions change the "held / left" numbers on the kitchen cards through the same room.
- The plan asked for a bake-time countdown; the database does not store when baking started, so the
  clock counts to the planned time out instead. Storing the start time can come with a later step.
- Notifying customers who favourited the product is step 3.5 (push).
