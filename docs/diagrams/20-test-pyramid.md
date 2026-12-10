# 20 · Test Strategy

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TB
  L["🔥 Load / traffic · k6<br/>LT-01…LT-05 · manual, recorded"]
  E["🧭 E2E · Playwright (web) + Maestro (app)<br/>~10 web flows · ~5 app flows"]
  A["🔌 API / integration · Vitest + Supertest + real Postgres<br/>every endpoint: allowed + forbidden role, idempotency, concurrency"]
  U["🧱 Unit · Vitest<br/>@scorns/domain ≥ 90% coverage · costing, scaler, loyalty, order FSM, zones"]
  AI["🤖 Agent evals · ~30 bilingual questions + 10 injection attacks"]
  L --- E --- A --- U
  AI -.- A
```

| When | What runs | Where |
|---|---|---|
| Every push | Biome, typecheck, unit, API tests (Neon branch), gitleaks | GitHub Actions `ci.yml` |
| Every PR | + Playwright smoke vs Vercel preview | `ci.yml` |
| Nightly | Full Playwright suite | `nightly-e2e.yml` |
| Before demo | Maestro flows on Android emulator, agent evals | local |
| Phase 8 | k6 LT-01…LT-05 against local API + Docker Postgres, then light run on Render | local |

Test cases are tracked in the "Scorns – Test Cases & Load Results" sheet, mirrored in `docs/testing/test-cases.csv`.
