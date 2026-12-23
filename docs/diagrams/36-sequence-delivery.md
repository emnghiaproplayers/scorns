# 36 · Sequence: delivery from cart to door (step 3.6)

Use case "Have it delivered". The browser only says **where**; the API works out the fee from the
rings the admin set. The counter gives the delivery to a shipper, and each shipper step moves the
order and the delivery together, so two people can never both win.

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  actor S as Counter staff
  actor H as Shipper
  participant A as API (Hono)
  participant D as PostgreSQL
  participant R as Socket.io

  C->>A: POST /api/delivery/quote {lat, lng}
  A-->>C: distance, ring and fee, or "too far"
  C->>A: POST /api/orders {items, delivery, requestedAt?}
  A->>A: Work out the fee again, check phone and time
  A->>D: Hold portions, INSERT order (DELIVERY) + delivery (PENDING), one transaction
  Note over C,D: The customer pays by bank transfer, then the kitchen prepares it (diagrams 08 and 30)
  S->>A: POST /api/admin/delivery/:code/assign {shipperId}
  A->>D: UPDATE delivery SET ASSIGNED while the food has not left
  H->>A: POST /api/shipper/deliveries/:code/action PICK_UP
  A->>D: order READY to OUT_FOR_DELIVERY, delivery to ON_THE_WAY, reserved to sold
  A-)R: order changed (after commit)
  R-)C: Order page says it is on the way
  H->>A: POST /api/shipper/deliveries/:code/action DELIVER {note?}
  alt both rows are where this step starts
    A->>D: order to DELIVERED, delivery to DELIVERED, INSERT history
    A-)R: order changed
    R-)C: Order page says delivered
  else someone changed it first
    A-->>H: 409, nothing is saved
  end
```
