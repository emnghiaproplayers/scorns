# 17 · Realtime: rooms & events

Rule: **clients never emit mutations over the socket.** Mutations go through HTTP; the API emits after the DB transaction commits.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  subgraph API["API services (after commit)"]
    os["OrderService"]
    bs["BakeService"]
    ps["PaymentService"]
    ls["LoyaltyService"]
    ss["SupportService"]
  end
  subgraph ROOMS["Socket.io rooms"]
    r1["branch:{id}:oven<br/>(public)"]
    r2["order:{code}<br/>(owner of order)"]
    r3["branch:{id}:staff<br/>(COUNTER, ADMIN)"]
    r4["branch:{id}:kitchen<br/>(BAKER)"]
    r5["user:{id}<br/>(signed-in customer)"]
  end
  os -- "oven:batch-updated" --> r1
  bs -- "oven:batch-updated / oven:batch-out" --> r1
  bs -- "bake:updated" --> r4
  os -- "order:created / order:status-changed" --> r3
  os -- "order:status-changed" --> r2
  ps -- "payment:received" --> r2
  ls -- "loyalty:points-changed / voucher:issued" --> r5
  ss -- "ticket:created" --> r3
  r1 --> web1["Web W04 / App M03"]
  r2 --> web2["Web W07-W08 / App M06-M07"]
  r3 --> adm["Admin A03 / A14"]
  r4 --> kit["Admin A06"]
  r5 --> acct["Web W12 / App M08"]
```

**Built so far:** the oven room is public and needs no token (it carries stock numbers only). The page reads the board over HTTP (`GET /api/oven`), joins with `oven:watch { branchId }`, patches numbers on `oven:batch-updated` and reads the board again after every reconnect (diagram 32). Order and staff rooms use signed tokens (diagrams 08 and 30). The JWT handshake below is the plan for later rooms.

## Connection lifecycle (client)

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API (HTTP)
  participant S as Socket.io
  C->>A: GET /api/realtime/token
  A-->>C: JWT { sub, role, branchId, exp: 5 min }
  C->>S: connect({ auth: { token } })
  S->>S: verify JWT, join allowed rooms
  S-->>C: oven:board-snapshot
  Note over C,S: on disconnect → auto-reconnect with fresh token,<br/>then request snapshot again (no missed state)
```

## Event contract (in `@scorns/shared/realtime`)

| Event | Payload |
|---|---|
| `oven:board-snapshot` | `{ batches: OvenBatchDTO[], serverTime }` |
| `oven:batch-updated` | `{ batchId, available, status }` |
| `oven:batch-out` | `{ batchId, productId, outAt }` |
| `order:created` | `{ orderCode, channel, totalVnd }` |
| `order:status-changed` | `{ orderCode, from, to, at }` |
| `payment:received` | `{ orderCode, amountVnd }` |
| `bake:updated` | `{ batchId, status }` |
| `loyalty:points-changed` | `{ balance, delta, tier }` |
| `voucher:issued` | `{ code, type, expiresAt }` |
| `ticket:created` | `{ ticketId, priority, summary }` |
