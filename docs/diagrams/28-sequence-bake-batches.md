# 28 · Sequence and state: plan and run a bake batch (step 2.3)

Use case "Plan the oven" (screen A05, `/admin/bakes`). Bakers and the owner create a batch (product,
portions, time out of the oven), start baking, mark it out, or cancel it. Only products flagged
`reservable` (the hot flavours such as matcha, bacon or cheese popcorn) can have a batch; plain ones
are sold at the counter. One bake of 100 is split into one batch per flavour. The product page shows
today's batches with the portions still free. Stock numbers are only changed by conditional UPDATEs and
the database refuses any row where `reservedQty + soldQty > quantity` (ADR-0005).

```mermaid
sequenceDiagram
  autonumber
  actor B as Baker or owner
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL
  actor C as Customer

  B->>W: Open /admin/bakes
  W->>A: GET /api/admin/bakes?date=today
  A->>A: requireRole OWNER or BAKER
  A->>D: Batches of the Vietnam day
  A-->>W: List with available = quantity - held - sold
  B->>W: Add a batch (12 matcha croissants, 15:30)
  W->>A: POST /api/admin/bakes (time sent as UTC)
  A->>D: Read product (reservable?)
  alt product is not reservable
    A-->>W: 409 NOT_RESERVABLE
  end
  A->>A: Windows: public = out - 60 min, early = public - 10 min
  A->>D: Insert PLANNED batch
  A-->>W: 201 the batch
  B->>W: Press "Start baking"
  W->>A: POST /api/admin/bakes/:id/action START
  A->>D: UPDATE status = BAKING WHERE id AND status = PLANNED
  alt row changed
    A-->>W: 200 BAKING
  else someone moved it first
    A-->>W: 409 INVALID_TRANSITION
  end
  B->>W: Press "Out of the oven"
  W->>A: POST /api/admin/bakes/:id/action OUT
  A->>D: UPDATE status = OUT, outAt = now WHERE id AND status = BAKING
  alt row changed
    A-->>W: 200 OUT (batch is now locked)
  else not baking yet, or moved first
    A-->>W: 409 INVALID_TRANSITION
  end
  C->>W: Open the product page
  W->>A: GET /api/products/:slug
  A->>D: Today's PLANNED, BAKING and OUT batches of the product
  A-->>W: Product with batches (time, status, free portions only)
  W-->>C: "Batch 15:30: 12 left"
  Note over C,D: Held portions are paid online first (step 2.4): once the kitchen confirms, the order cannot be cancelled
```

## State of a batch

```mermaid
stateDiagram-v2
  [*] --> PLANNED: baker schedules
  PLANNED --> BAKING: Start baking
  PLANNED --> CANCELLED: Cancel
  BAKING --> OUT: Out of the oven (outAt = now)
  BAKING --> CANCELLED: Cancel
  OUT --> SOLD_OUT: no portions left (step 2.4 onwards)
  SOLD_OUT --> OUT: a hold expires (step 2.6)
  CANCELLED --> [*]
```

## Editing rules

```mermaid
flowchart TD
  A[Change quantity or time] --> B{Status PLANNED or BAKING?}
  B -- no --> X[409 BATCH_LOCKED]
  B -- yes --> C{New quantity at least held + sold?}
  C -- no --> Y[409 BELOW_COMMITTED]
  C -- yes --> D[One UPDATE saves it; windows follow the new time]
```
