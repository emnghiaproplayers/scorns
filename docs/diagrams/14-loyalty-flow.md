# 14 · Loyalty: earn, redeem, expire, reverse

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TB
  subgraph EARN["Earn (order → PAID)"]
    e1["points = floor(paid ÷ 10,000) × tierMultiplier"] --> e2["INSERT PointTransaction EARN<br/>(unique per order) expiresAt = +12 months"]
    e2 --> e3["balance += points · lifetimeSpend += paid"]
    e3 --> e4{"lifetimeSpend crosses tier threshold?"}
    e4 -- yes --> e5["tier ↑ · emit loyalty:points-changed · push"]
  end
  subgraph REDEEM["Redeem"]
    r1["Customer taps Redeem (reward cost C)"] --> r2["UPDATE loyalty_account SET balance = balance − C<br/>WHERE id = ? AND balance ≥ C"]
    r2 -- "0 rows" --> r3["409 NOT_ENOUGH_POINTS"]
    r2 -- "1 row" --> r4["consume EARN lines FIFO (remaining −=)"]
    r4 --> r5["INSERT REDEEM + Redemption + Voucher / EarlyAccessPass"]
  end
  subgraph EXPIRE["Expire (daily job)"]
    x1["EARN lines with expiresAt < now AND remaining > 0"] --> x2["INSERT EXPIRE (−remaining) · remaining = 0 · balance −="]
  end
  subgraph REVERSE["Reverse (order refunded)"]
    v1["INSERT REVERSAL (−earned, capped at balance)"]
  end
  subgraph RECON["Reconcile (daily job)"]
    k1["Σ ledger.delta == balance ?"] -- no --> k2["alert owner · AuditLog"]
  end
```

## Tiers & rewards (defaults, editable in A13)

| Tier | Lifetime spend | Multiplier | Perk |
|---|---|---|---|
| 🥉 Bronze | 0 | ×1.0 | – |
| 🥈 Silver | ≥ 2,000,000đ | ×1.2 | Mystery Bag pre-alert (P2) |
| 🥇 Gold | ≥ 5,000,000đ | ×1.5 | Early OvenDrop reserve (10 min) |

| Reward | Cost | Issues |
|---|---|---|
| Voucher 20,000đ | 50 pts | `Voucher(AMOUNT)` valid 30 days |
| Free butter croissant | 80 pts | `Voucher(FREE_ITEM)` |
| Early reserve pass (7 days) | 120 pts | `EarlyAccessPass` |
