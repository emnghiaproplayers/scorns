# 0005 · Atomic conditional UPDATE for stock holds
- Status: Accepted
- Date: 2026-12-10

## Context
Many customers may tap "reserve" for the last items of a batch at the same moment. "Read available, then write" causes overselling.

## Decision
Holds and sales change stock with one statement:
`UPDATE bake_batch SET reserved_qty = reserved_qty + :n WHERE id = :id AND quantity - reserved_qty - sold_qty >= :n` (0 rows ⇒ `SOLD_OUT`), plus a DB `CHECK (reserved_qty + sold_qty <= quantity)` as a safety net. Same pattern for loyalty redemption (`balance >= cost`).

## Consequences
- + No oversell, no explicit locks, works on any Postgres.
- + Provable with k6 LT-02 (200 users vs 10 items).
- − Needs raw SQL or Prisma `updateMany` with a computed condition; documented in `.agents/rules/database-prisma.md`.
