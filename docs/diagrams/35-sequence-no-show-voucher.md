# 35 · Sequence: staff end a paid order, and a late payment (step 3.3)

Use case "Collect the order". Nothing ends a paid order by itself. When a customer does not come or
cannot be served, staff try to reach them and then press "No show" or "Cancel order": the portions go
back to the oven board and the customer gets a voucher for the whole order, valid 30 days. Money that
arrives after the hold ran out is taken only while portions remain; otherwise the order becomes
`NEEDS_REFUND`.

```mermaid
sequenceDiagram
  autonumber
  actor S as Counter staff
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io
  actor C as Customer

  S->>C: Call the customer
  S->>A: POST /api/admin/orders/:code/action NO_SHOW or CANCEL
  A->>D: UPDATE order SET new status WHERE status = the one staff saw
  alt a row changed
    A->>D: UPDATE bake_batch SET reserved_qty = reserved_qty - n
    A->>D: INSERT voucher (value = order total, 30 days, sourceOrderId unique)
    A->>D: INSERT order_status_history
  else someone else moved it first
    A-->>S: 409, the board refreshes
  end
  A-)R: oven:batch-updated and staff:orders-changed (after commit)
  R-)C: Order page refreshes
  C->>A: GET /api/orders/:id
  A-->>C: status + voucher { code, valueVnd, expiresAt }

  Note over A,D: Money that arrives late (SePay webhook)
  alt order EXPIRED and portions still free
    A->>D: Hold the portions again, order becomes PAID
  else portions are gone
    A->>D: Order becomes NEEDS_REFUND, payment kept on record
    S->>S: Refund by hand
  end
```

## Notes

- Two presses at the same time pay out once: the conditional UPDATE lets only one win, and
  `voucher.source_order_id` is unique as a second guard.
- The voucher can be seen on the order page; spending it at checkout is step 5.2.
- Checked on a real database by `pnpm test:pickup`.
