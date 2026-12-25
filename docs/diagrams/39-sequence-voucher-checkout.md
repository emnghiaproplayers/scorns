# 39. Paying with a voucher

Step 3.7c. A voucher is taken by one conditional update (`usedAt IS NULL`), inside the same
transaction that holds the portions, so two orders can never both use it.

## Place an order with a voucher

```mermaid
sequenceDiagram
  actor C as Customer
  participant W as Web (cart)
  participant A as API
  participant DB as Postgres
  W->>A: GET /vouchers
  A-->>W: My unused vouchers that have not ended
  C->>W: Picks one, presses Hold
  W->>A: POST /orders (items, voucherCode)
  A->>DB: BEGIN, hold portions
  A->>DB: UPDATE voucher SET usedAt WHERE usedAt IS NULL
  alt voucher already used or ended
    A->>DB: ROLLBACK
    A-->>W: 409 VOUCHER_UNAVAILABLE
  else taken
    A->>DB: Create order (discount, total, usedVoucherId)
    opt total is 0
      A->>DB: Order PAID, new voucher for what is left
    end
    A->>DB: COMMIT
    A-->>W: 201 order (QR only when there is money to transfer)
  end
```

## After the order

```mermaid
sequenceDiagram
  participant S as SePay
  participant A as API
  participant DB as Postgres
  alt paid in time
    S->>A: Webhook for the total after discount
    A->>DB: Order PAID, new voucher for what is left (same end date)
  else hold runs out
    A->>DB: Order EXPIRED, portions back, voucher usedAt = null
  else money arrives after expiry
    S->>A: Webhook
    A->>DB: Take portions and voucher again
    A->>DB: Both free: PAID, otherwise NEEDS_REFUND
  end
  Note over A,DB: Staff cancel or no-show: one voucher for money paid plus voucher used
```
