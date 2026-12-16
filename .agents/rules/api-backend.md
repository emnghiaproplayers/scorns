---
trigger: glob
globs: "apps/api/**"
description: Rules for the Hono + Socket.io API service.
---

# API (apps/api)

## Structure
- Layers by folder: `src/services/<name>-service.ts` (business orchestration), `src/repositories/<name>-repository.ts` (Prisma queries), `src/middleware/` (requireRole, currentUser, otpGuard), `src/config/` (env, database, auth wiring), `src/utils/` (logger, errors), each with `*.test.ts` next to it. Route definitions live in `@scorns/shared` (ADR-0008). See `docs/learning/repo-structure.md`.
- `src/adapters/<kind>/` contains the interface plus implementations (`sepay.ts`, `dev-otp.ts`, `gemini.ts`, `groq.ts`, `expo-push.ts`, `in-house.ts`, `fake-*.ts`). Select them in `src/adapters/index.ts` from env.
- `src/realtime/` contains the Socket.io server, JWT handshake, room helpers and typed emitters (event types come from `@scorns/shared/realtime`).
- `src/jobs/` contains idempotent job functions, exposed via `POST /internal/jobs/:name`. Protect them with an `INTERNAL_JOB_SECRET` header.

## Request handling
1. Auth session (Better Auth) → 2. `requireRole(...)` → 3. Zod-validate params/body → 4. service → 5. Zod-validated response.
- Errors: `throw new AppError('SOLD_OUT', 409)`. A global handler maps them to `{ error: { code, message } }`. Never leak stack traces.
- Wrap multi-table writes in `prisma.$transaction`. Emit socket events **after** the transaction commits.
- Every mutating endpoint gets tests for: allowed role → 2xx, forbidden role → 403, invalid input → 400.
- Log with pino (`logger.info({ orderCode }, 'order paid')`). Never log tokens, OTP codes in production, or full phone numbers (mask them as `+8490****123`).

## Webhooks
- `POST /webhooks/sepay`: verify auth first, then insert `WebhookEvent` (unique). On a duplicate, return 200 and do nothing. Process in one transaction. Always reply quickly with 200 once the event is stored.

## Realtime
- Clients connect with `auth: { token }` from `GET /realtime/token` (JWT, 5 min). On connect, join rooms by role. Send `oven:board-snapshot` on join.
- Never accept mutation events from clients.

## Performance
- Paginate list endpoints (`cursor`, `limit ≤ 50`). Add DB indexes for every new `WHERE` pattern.
- Cache the public oven board in memory for 2 seconds max. Invalidate it on emit.
