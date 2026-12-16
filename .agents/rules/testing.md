---
trigger: glob
globs: "**/*.test.ts, **/*.test.tsx, **/*.spec.ts, tests/**, apps/mobile/.maestro/**"
description: Testing conventions for Vitest, Supertest, Playwright, Maestro and k6.
---

# Testing

- **Unit (Vitest):** `packages/domain` must stay ≥ 90% covered. Use table-driven tests with hand-calculated expected numbers (costing, scaler rounding, points, zones, FSM).
- **API (Vitest + Supertest):** run against a real Postgres (local Docker or a Neon branch in CI). Reset with transactions or truncation per file. Use `Fake*` adapters. For each endpoint, cover allowed role, forbidden role and invalid input.
- **Concurrency tests:** fire N parallel requests with `Promise.all` and assert exact final stock / points.
- **Time:** inject a clock (`now()` from `@scorns/domain/clock`) so expiry tests don't sleep.
- **E2E web (Playwright):** in `tests/e2e-web/`; use `data-testid`; read OTP codes from the dev inbox API; trigger payments with the webhook simulator.
- **E2E app (Maestro):** YAML flows in `apps/mobile/.maestro/`, one per user flow, using `testID`s.
- **Load (k6):** scripts in `tests/load/` named `lt-0X-<slug>.js` with `thresholds` that encode plan §12 targets. Export summaries to `tests/load/results/`.
- **AI evals:** `apps/api/src/services/agent/evals/*.json` (question, locale, expected tool, must-include, must-not-include).
- Every new user-visible flow or rule gets a row in `docs/testing/test-cases.csv` (use the `add-test-case` skill).
- Test names in English and behaviour-style: `it('rejects hold when batch has fewer items than requested')`.
