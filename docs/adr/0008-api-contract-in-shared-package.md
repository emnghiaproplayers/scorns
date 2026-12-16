# 0008 · API contract lives in a shared package
- Status: Accepted
- Date: 2026-12-13

## Context
Web and mobile need typed calls to the API (Hono RPC, plan step 1.2). Hono derives the client type from
the route definitions. Those live naturally in `apps/api`, but apps must not import other apps.

## Decision
Route definitions (`createRoutes`) and Zod schemas live in `@scorns/shared`. The API application passes in
the data sources (service and repository stay in `apps/api/src/services` and `apps/api/src/repositories`). Clients import `createApiClient`
from `@scorns/shared/client`, which only pulls in types.

## Consequences
- + One definition for validation, OpenAPI docs and both clients; renaming a field breaks typecheck everywhere.
- + Dependency direction stays apps → packages.
- - `@scorns/shared` now depends on Hono, and the routes must stay free of Node-only calls.
- - A module's HTTP part is in `packages/shared`, not next to its service.

## Alternatives considered
- `import type` from `apps/api` in web and mobile: breaks the dependency direction and drags server types into client typecheck.
- A hand-written fetch client: no shared route definitions, so paths and parameters can drift.
