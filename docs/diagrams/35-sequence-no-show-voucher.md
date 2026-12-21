# 35 · Sequence: a ready order nobody collects, and a late payment (step 3.3)

Use case "Collect the order". After payment the portions are kept until the batch is out plus 30
minutes (`pickupDeadline`). If the customer does not come, a scheduled job (or the counter's "No show"
button) turns the order into `NO_SHOW`: the portions go back to the oven board and the customer gets a
voucher for the whole order, valid 30 days. Money that arrives after the hold ran out is taken only
while portions remain; otherwise the order becomes `NEEDS_REFUND`.

```mermaid
sequenceDiagram
  autonumber
  participant G as GitHub Actions (every 5 min)
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io
  actor C as Customer
  actor S as Counter staff

  Note over D: Order is READY, pickupDeadline = out time + 30 min
  G->>A: POST /internal/jobs/sweep (Bearer JOB_SECRET)
  A->>D: Expire unpaid holds (expireDue)
  A->>D: SELECT READY orders WHERE pickupDeadline <= now
  loop each overdue order, one transaction
    A->>D: UPDATE order SET NO_SHOW WHERE status = READY AND pickupDeadline <= now
    alt a row changed
      A->>D: UPDATE bake_batch SET reserved_qty = reserved_qty - n
      A->>D: INSERT voucher (value = order total, 30 days, sourceOrderId unique)
      A->>D: INSERT order_status_history (NO_SHOW)
    else already handled by someone else
      A->>A: Do nothing
    end
  end
  A-)R: oven:batch-updated and staff:orders-changed (after commit)
  R-)C: Order page refreshes
  C->>A: GET /api/orders/:id
  A-->>C: status NO_SHOW + voucher { code, valueVnd, expiresAt }

  S->>A: POST /api/admin/orders/:code/action NO_SHOW (same rule, same voucher)

  Note over A,D: Money that arrives late (SePay webhook)
  alt order EXPIRED and portions still free
    A->>D: Hold the portions again, order becomes PAID
  else portions are gone
    A->>D: Order becomes NEEDS_REFUND, payment kept on record
    S->>S: Refund by hand (ticket for staff)
  end
```

## Notes

- Two sweeps at the same time pay out once: the conditional UPDATE lets only one win, and
  `voucher.source_order_id` is unique as a second guard.
- Only `READY` orders become no-shows. An order still `PAID` or `PREPARING` after the deadline is the
  kitchen's delay, not the customer's, so it is left for staff.
- The voucher can be seen on the order page; spending it at checkout is step 5.2.
- Checked on a real database by `pnpm test:pickup` (collected, no-show twice at once, late money with
  stock, late money without stock).
