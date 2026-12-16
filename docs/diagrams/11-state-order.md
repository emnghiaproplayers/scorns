# 11 · Order State Machine

All transitions go through `transitionOrder(from, to)` in `packages/domain/src/order.ts`, which returns the `OrderStatusHistory` line to save. Any transition not drawn here is rejected (`InvalidOrderTransition`).

**Cancelling:** a customer can cancel only while `PENDING_PAYMENT`. From `PAID` onwards there is no arrow to `CANCELLED`: once the kitchen has confirmed, the food is made, so the order cannot be cancelled (a paid order the shop cannot serve goes to `NEEDS_REFUND`). Held orders are paid online only, so a no-show never leaves unpaid food behind.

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
  PAID --> NEEDS_REFUND: shop cancels after payment
  PREPARING --> READY: packed / batch out of oven

  READY --> PICKED_UP: pickup code verified
  READY --> NO_SHOW: now > pickupDeadline (voucher issued)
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
| → EXPIRED / CANCELLED | `reservedQty −n`, emit `oven:batch-updated` |
| → PICKED_UP / DELIVERED | `reservedQty −n`, `soldQty +n` |
| → NO_SHOW | `reservedQty −n` (back to shelf), issue `NO_SHOW_REFUND` voucher |
| → NEEDS_REFUND / REFUNDED | open HIGH ticket; on REFUNDED write `REVERSAL` points |
