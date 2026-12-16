# AGENTS.md: Scorns

Instructions for AI coding agents (Antigravity, Claude Code, Codex, Cursor…). Read this file fully before doing anything. Detailed rules live in `.agents/rules/`, and repeatable procedures live in `.agents/skills/`.

## 1. What this project is
Scorns is a bakery commerce platform (Da Nang, Vietnam): **Next.js web** (storefront + admin + shipper + QR reheat page), **Expo mobile app** (customers), **Node API** (Hono + Socket.io). Flagship features: **OvenDrop** (live oven board + batch reservations), **Cost & Batch Scaler**, **loyalty ledger**, **AI customer-service agent**, **QR reheat timer**.
It is a **CV / learning project built solo in ~6 weeks**, and **every external service must be free** (paid services are simulated behind adapters).

**Source of truth:** `docs/plan.md` (Vietnamese). It defines screens (§7), data (§8), business rules (§9), design (§11), tests (§12) and the **ordered step list (§13)**. Diagrams: `docs/diagrams/`. Decisions: `docs/adr/`.

## 2. Golden rules
1. **Work one plan step at a time.** Find the first unchecked `- [ ]` step in `docs/plan.md` §13. Before coding, propose a short plan and **wait for the developer's approval**. Do not jump ahead or "also do" future steps.
2. **Language:**
   - Talk to the developer in **Vietnamese**.
   - Write **everything in the repo in English**: identifiers, comments, commit messages, API fields, logs, test names, technical docs.
   - The only exception is user-facing UI copy, which goes in `packages/i18n` with **both `vi` and `en`**.
3. **Teach while building.** The developer is returning after a long break and has **never built mobile apps**. After each step, explain in Vietnamese in 3–6 sentences what was done and why. For anything in `apps/mobile`, compare it with the web equivalent (see `docs/learning/mobile-for-web-devs.md`).
4. **Never invent library APIs.** Check the installed version in `package.json` and read the official docs for that version before writing code. Do not upgrade a major version without an ADR.
5. **Free tier only.** Do not add a paid service or a dependency that requires a credit card. Ask first before adding any new dependency, and explain why it is needed.
6. **No secrets in git.** Use `.env` (ignored) and keep `.env.example` updated. Never print secrets in logs.
7. **Definition of Done** (plan §14): the step's "Kiểm tra" passes · `pnpm lint && pnpm typecheck && pnpm test` green · tests added · i18n keys for vi + en · `.env.example` updated · the step ticked `[x]` · Conventional Commit message proposed.
8. **Do not commit or push unless the developer asks.**

## 3. Tech stack (pinned majors)
pnpm workspaces + Turborepo · TypeScript strict · Biome · **Next.js 16** (App Router), Tailwind CSS v4, shadcn/ui, Motion, next-intl · **Expo SDK 58**, Expo Router, NativeWind · TanStack Query v5 · React Hook Form + Zod · **Hono 4** on Node + `@hono/zod-openapi` · **Socket.io 4** · **Prisma 7** + **PostgreSQL (Neon)** · **Better Auth** (Google, phoneNumber, admin plugins, `@better-auth/expo`) · **Vercel AI SDK 7** + Gemini (primary) + Groq (fallback) · SePay Test mode + VietQR · Cloudinary · Expo Notifications · Leaflet + OpenStreetMap · pino · Vitest, Supertest, Playwright, Maestro, k6 · GitHub Actions → Vercel (web), Render (api), Neon (db), EAS (APK).

## 4. Repository map
```
apps/web        Next.js: app/[locale]/(shop|account), app/admin, app/shipper, app/reheat, app/dev
apps/mobile     Expo Router: app/(tabs)/{oven,orders,rewards,chat,profile}; .maestro/
apps/api        src/{config,middleware,services,repositories,adapters,realtime,jobs,utils}; services/agent/evals/ (see docs/learning/repo-structure.md)
packages/shared Zod schemas, DTOs, socket event contracts, constants
packages/domain Pure business logic (no framework imports): costing, scaler, loyalty, order FSM, zones, money
packages/db     Prisma schema, migrations, seed
packages/ui-tokens  Vintage palette & typography for Tailwind (web) and NativeWind (mobile)
packages/i18n   vi.json / en.json
packages/config tsconfig + biome presets
tests/e2e-web   Playwright · tests/load  k6
docs/           plan.md, diagrams/, adr/, learning/, testing/
```
Dependency direction: apps → packages; `shared` → `domain`; `domain` imports nothing internal. Packages never import apps.

## 5. Commands (target; create them in Step 0.2 and keep this list true)
```
pnpm install
pnpm dev                       # all apps via turbo
pnpm --filter web dev          # http://localhost:3000
pnpm --filter api dev          # http://localhost:4000
pnpm --filter mobile start     # Expo
pnpm lint | pnpm typecheck | pnpm test | pnpm build
pnpm db:migrate | pnpm db:seed | pnpm db:studio
pnpm test:e2e                  # Playwright
pnpm agent:eval                # AI agent evaluation suite
pnpm webhook:simulate          # signed fake SePay webhook to local API
pnpm i18n:check                # missing translation keys
k6 run tests/load/<script>.js
maestro test apps/mobile/.maestro/
```

## 6. Non-negotiable business invariants
- Money is integer VND (`Int`). Times are stored in UTC and displayed in `Asia/Ho_Chi_Minh`.
- Stock changes **only** through atomic conditional updates on `BakeBatch` (ADR-0005). Never read-then-write.
- Order status changes **only** through `transitionOrder()` in `packages/domain`.
- Webhooks are idempotent (`WebhookEvent` unique key) and processed in one DB transaction.
- Points live in an append-only ledger; there is exactly one EARN per order (ADR-0006).
- Socket clients never mutate state. The API emits events **after** commit.
- Authorization is enforced in the API (`requireRole`), never only in the UI.
- The AI agent answers only from tool results. Write tools need explicit user approval and reuse the normal services (ADR-0007). Never send phone numbers or addresses to the LLM.
- Every table that can be split by store has `branchId`.

## 7. Style & conventions
- Files `kebab-case.ts`; React components `PascalCase`; variables/functions `camelCase`; DB models `PascalCase` with `@@map` to `snake_case` tables.
- Prefer small pure functions; put business rules in `packages/domain` with unit tests.
- Validate all inputs with Zod schemas from `packages/shared`; infer types from schemas.
- Errors: throw typed `AppError(code, httpStatus)`; the API returns `{ error: { code, message } }`.
- UI follows the vintage palette in `.agents/rules/ui-design-system.md`; no hard-coded hex values outside `packages/ui-tokens`.
- Branches `feature/step-<phase>-<n>-<slug>`; Conventional Commits.

## 8. When unsure
Ask the developer one clear question in Vietnamese rather than guessing, especially about business rules, new dependencies, or anything that costs money.
