# 11 · Order State Machine

All transitions go through `transitionOrder(from, to)` in `packages/domain/src/order.ts`, which returns the `OrderStatusHistory` line to save. Any transition not drawn here is rejected (`InvalidOrderTransition`).

**Cancelling:** a customer can cancel only while `PENDING_PAYMENT`. After payment only staff can cancel (`PAID`, `PREPARING`, `READY`), and the customer gets a voucher for the whole order. Nothing expires a ready order by itself: staff try to reach the customer, then press "No show" or "Cancel order".

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
stateDiagram-v2
  [*] --> PENDING_PAYMENT: order created (stock held)
  [*] --> PAID: counter sale paid at desk

  PENDING_PAYMENT --> PAID: webhook amount ≥ total
  PENDING_PAYMENT --> EXPIRED: holdExpiresAt passed (release stock)
  PENDING_PAYMENT --> CANCELLED: customer cancels (release stock)

  EXPIRED --> PAID: late payment and stock re-reserved
  EXPIRED --> NEEDS_REFUND: late payment, no stock

  PAID --> PREPARING: staff starts packing
  PAID --> CANCELLED: staff cancels (voucher)
  PREPARING --> CANCELLED: staff cancels (voucher)
  READY --> CANCELLED: staff cancels (voucher)
  PAID --> NEEDS_REFUND: shop cannot serve it
  PREPARING --> READY: packed / batch out of oven

  READY --> PICKED_UP: pickup code verified
  READY --> NO_SHOW: staff marks it (voucher)
  READY --> OUT_FOR_DELIVERY: shipper picked up

  OUT_FOR_DELIVERY --> DELIVERED: shipper confirms
  OUT_FOR_DELIVERY --> NEEDS_REFUND: delivery failed

  NEEDS_REFUND --> REFUNDED: staff refunds manually (or voucher)

  PICKED_UP --> [*]
  DELIVERED --> [*]
  NO_SHOW --> [*]
  CANCELLED --> [*]
  REFUNDED --> [*]
```

| Event | Side effects |
|---|---|
| → PAID | create `Payment`, set `pickupDeadline`, `EARN` points, notify staff room + order room |
| → EXPIRED / CANCELLED | `reservedQty −n`, emit `oven:batch-updated`; a paid order cancelled by staff also gets a `NO_SHOW_REFUND`-style voucher |
| → PICKED_UP / OUT_FOR_DELIVERY | `reservedQty −n`, `soldQty +n` (the food has left the shop) |
| → NO_SHOW | `reservedQty −n` (back to shelf), issue `NO_SHOW_REFUND` voucher |
| → NEEDS_REFUND / REFUNDED | open HIGH ticket; on REFUNDED write `REVERSAL` points |
