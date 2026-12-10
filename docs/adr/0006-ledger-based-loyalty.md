# 0006 · Ledger-based loyalty points
- Status: Accepted
- Date: 2026-12-10

## Decision
Points live in an append-only `PointTransaction` ledger (`EARN`, `REDEEM`, `EXPIRE`, `ADJUST`, `REVERSAL`). `LoyaltyAccount.pointsBalance` is a cache reconciled daily. FIFO expiry via `remaining` on EARN lines. Unique EARN per order.

## Consequences
- + Full audit trail, easy to explain to customers, no "lost points" bugs.
- − Slightly more complex queries; reconciliation job required.
