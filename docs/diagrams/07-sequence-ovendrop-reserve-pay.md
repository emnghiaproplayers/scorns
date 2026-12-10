# 07 · Sequence: Reserve from a batch → pay → pick up

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','actorBkg':'#F6EEDC','actorBorder':'#6B4226','noteBkgColor':'#EBCB8B','noteTextColor':'#3B2A1E','activationBkgColor':'#FBF7EE'}}}%%
sequenceDiagram
  autonumber
  actor K as Customer (web/app)
  participant API as Scorns API
  participant DB as PostgreSQL
  participant RT as Socket.io
  participant S as SePay (Test)
  actor ST as Counter staff

  K->>API: POST /orders { batchId, qty: 2, fulfillment: PICKUP }
  API->>API: auth / guest OTP token, Zod validate, check reserve window (public vs early)
  API->>DB: BEGIN
  API->>DB: UPDATE bake_batch SET reserved_qty = reserved_qty + 2<br/>WHERE id = ? AND quantity - reserved_qty - sold_qty >= 2
  alt 0 rows updated
    API->>DB: ROLLBACK
    API-->>K: 409 SOLD_OUT
  else 1 row updated
    API->>DB: INSERT order (PENDING_PAYMENT, holdExpiresAt = now + 10m) + items
    API->>DB: COMMIT
    API->>RT: emit oven:batch-updated (available −2)
    RT-->>K: board refreshes for everyone
    API-->>K: 201 { orderCode, vietQrUrl, transferNote: "SCN7K3Q", expiresAt }
  end

  K->>K: Open bank app, scan VietQR, transfer
  S->>API: POST /webhooks/sepay (content "SCN7K3Q", amount)
  API->>API: verify signature / API key
  API->>DB: INSERT webhook_event (unique provider+id)
  alt duplicate
    API-->>S: 200 OK (ignored)
  else first time
    API->>DB: BEGIN · INSERT payment · order → PAID · pickupDeadline = outAt + 30m · EARN points · COMMIT
    API->>RT: emit order:status-changed (to order room + staff room)
    RT-->>K: "Payment received ✓"
    RT-->>ST: new paid order (sound)
    API-->>S: 200 OK
  end

  Note over K,ST: Batch comes out of the oven → push "Your croissants are ready"
  K->>ST: Show pickup code
  ST->>API: POST /orders/SCN7K3Q/pickup { code }
  API->>DB: order → PICKED_UP · reserved_qty −2 · sold_qty +2
  API->>RT: emit oven:batch-updated, order:status-changed

  opt Customer never comes
    API->>API: job markNoShows (now > pickupDeadline)
    API->>DB: order → NO_SHOW · reserved_qty −2 (back to shelf) · issue voucher 100% (30 days)
    API->>RT: emit oven:batch-updated
  end
  opt Not paid within 10 min
    API->>API: lazy check or job sweepExpiredHolds
    API->>DB: order → EXPIRED · reserved_qty −2
    API->>RT: emit oven:batch-updated
  end
```
