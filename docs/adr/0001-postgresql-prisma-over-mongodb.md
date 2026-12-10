# 0001 · PostgreSQL + Prisma instead of MongoDB
- Status: Accepted
- Date: 2026-12-10

## Context
The developer previously used MongoDB. The project needs money handling, strict relations (orders ↔ items ↔ batches ↔ payments), uniqueness guarantees for idempotency, and SQL aggregation for costing. The owner asked for "what companies use most today".

## Decision
Use **PostgreSQL on Neon (free)** with **Prisma ORM, pinned to major 7**.

## Consequences
- + Most-used database among developers (Stack Overflow Developer Survey 2025); valuable CV skill.
- + DB-level constraints (`CHECK`, partial `UNIQUE`) protect against oversell, double payment, double points.
- + Neon branching gives disposable databases for CI.
- + Prisma: generated types, migrations, huge doc/AI familiarity.
- − New learning curve (SQL, migrations). Mitigated by Prisma and step-by-step plan.
- − Prisma 8 is newer; we stay on 7 (supported for 18 months after 8 GA) until a later ADR.

## Alternatives considered
MongoDB + Mongoose (familiar, but weaker relational guarantees); Drizzle (closer to SQL, less mainstream in enterprises); Supabase (more lock-in).
