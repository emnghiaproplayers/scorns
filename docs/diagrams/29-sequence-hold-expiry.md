# 29 · Sequence: a hold runs out (step 2.6)

Use case "Hold portions and pay" (screens C06/C07). A customer holds portions for 10 minutes. If the
money has not arrived by then, the order becomes `EXPIRED` and the portions go back to the batch, so
the next customer can take them. Two paths run the **same** repository function: a lazy check whenever
an order is read or placed, and a scheduled sweep (GitHub Actions, about every 5 minutes, which also
wakes the sleeping free server). The order only moves with a conditional update, so running both at the
same moment gives the portions back exactly once. Money arriving later is handled by the payment
webhook (diagram 08): the portions are taken again if they are still free, otherwise `NEEDS_REFUND`.

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL
  participant G as GitHub Actions

  C->>W: Hold 2 portions
  W->>A: POST /api/orders
  A->>D: UPDATE bake_batch reserved_qty + 2 (conditional)
  A->>D: Insert PENDING_PAYMENT order, holdExpiresAt = now + 10 min
  A-->>W: 201 order with QR and countdown
  Note over C,W: 10 minutes pass without a transfer

  par lazy path
    C->>W: Order page asks again (every 5 s)
    W->>A: GET /api/orders/:id
    A->>D: expireDue(now)
  and scheduled path
    G->>A: POST /internal/jobs/sweep (Bearer JOB_SECRET)
    A->>A: Check the secret (503 if not configured, 401 if wrong)
    A->>D: expireDue(now)
  end

  loop each PENDING_PAYMENT order with holdExpiresAt passed
    D->>D: UPDATE order SET EXPIRED WHERE status = PENDING_PAYMENT
    alt one row changed (this caller won)
      D->>D: reserved_qty minus quantity for each item
      D->>D: Insert status history
    else someone else already moved it
      D->>D: Nothing: portions are not given back twice
    end
  end

  A-->>W: Order with status EXPIRED
  A-)W: Socket event order:expired (after commit)
  W-->>C: "Expired, portions released" and an Order again link
```

## Notes

- `expireDue` is bounded (100 orders per call) so one sweep never runs for long; the next run continues.
- A paid order is never touched: the conditional update only matches `PENDING_PAYMENT`.
- The sweep secret is compared in constant time. Without `JOB_SECRET` the endpoint is closed (503).
- The product page may show the old number of free portions for a short while (page cache); it refreshes
  by itself. Holding checks the real stock, so nothing can be oversold.
