---
name: db-change
description: Safely change the Prisma schema (add/modify models, fields, indexes, constraints), create a migration, update the seed and docs. Use for any database schema change.
---

# DB change

1. Explain the change and why (link to the plan step or rule). Check `docs/diagrams/05-erd.md` for naming consistency.
2. Edit `packages/db/prisma/schema.prisma` following `.agents/rules/database-prisma.md` (`@@map`, `branchId`, Int VND, Decimal for costing).
3. Run `pnpm db:migrate --name <snake_case_description>`. If a constraint can't be expressed in Prisma (CHECK, partial unique), use `--create-only` and append raw SQL to the generated migration before applying it.
4. Make sure the migration is **additive**, or provide a safe two-step plan if it's destructive. Never edit applied migrations.
5. Update `packages/db/prisma/seed.ts` (keep it idempotent) and run `pnpm db:seed` twice to prove there are no duplicates.
6. Update the Zod schemas in `packages/shared` if the API shape changes.
7. Update `docs/diagrams/05-erd.md` (both the diagram and the constraints table), and `docs/plan.md` §8 if the meaning changed. Re-render check: the Mermaid block must still be valid.
8. Add or adjust repository/API tests.
