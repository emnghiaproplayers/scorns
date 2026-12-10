---
trigger: glob
globs: "packages/db/**, **/*.prisma, **/repository.ts"
description: Prisma 7 + PostgreSQL rules, migrations, and race-safe update patterns.
---

# Database (Prisma 7 + PostgreSQL on Neon)

- The schema lives in `packages/db/prisma/schema.prisma`. Models are `PascalCase` with `@@map("snake_case")`; fields are `camelCase` with `@map` when needed.
- Every model has `id String @id @default(cuid())` (or `uuid`), plus `createdAt` and `updatedAt`.
- Money: `Int` (VND). Costing quantities and unit costs: `Decimal`. Bilingual text: `Json` `{vi,en}`.
- Add `branchId` to anything that can be split per store.
- Migrations: `pnpm db:migrate --name <snake_case>` in dev, `prisma migrate deploy` in CI/Render. Never edit an applied migration. Use the `db-change` skill.
- Keep constraints Prisma cannot express in a hand-written SQL migration: `CHECK (reserved_qty + sold_qty <= quantity)`, `CHECK (points_balance >= 0)`, partial unique `(order_id) WHERE type = 'EARN'`.
- After schema changes, update `docs/diagrams/05-erd.md` and `docs/plan.md` §8 if the meaning changed.

## Race-safe patterns (ADR-0005)
- Stock hold (raw SQL inside a transaction):
  ```sql
  UPDATE bake_batch
  SET reserved_qty = reserved_qty + $1
  WHERE id = $2 AND quantity - reserved_qty - sold_qty >= $1
  ```
  Use `tx.$executeRaw` and check the affected row count (0 means `SOLD_OUT`).
- Redemption: `UPDATE loyalty_account SET points_balance = points_balance - $1 WHERE id = $2 AND points_balance >= $1`.
- Never do `findUnique` → compute → `update` for counters.
- Idempotency: rely on unique constraints and catch Prisma `P2002` as "already processed".

## Seed
- `packages/db/prisma/seed.ts` must be idempotent (upsert by slug or code). It contains 1 Da Nang branch, 6 categories, ~15 products (bilingual), reheat guides, ingredients and recipes with realistic VND prices, delivery zones, rewards, and one staff user per role (passwords from env).
