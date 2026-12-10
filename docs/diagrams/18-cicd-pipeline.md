# 18 · CI/CD Pipeline & Git workflow

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  A["feature/step-2-4-order-hold"] -->|push| B["GitHub Actions: ci.yml"]
  B --> B1["pnpm install (cache)"]
  B1 --> B2["biome check"]
  B2 --> B3["tsc typecheck (turbo)"]
  B3 --> B4["vitest unit (domain)"]
  B4 --> B5["create Neon branch → prisma migrate → API tests → delete branch"]
  B5 --> B6["gitleaks secret scan"]
  B6 --> C{"All green?"}
  C -- no --> X["❌ block merge"]
  C -- yes --> D["Open PR → Vercel preview URL"]
  D --> E["Playwright smoke vs preview"]
  E --> F["Squash merge to main"]
  F --> G["Vercel deploy web"]
  F --> H["Render deploy API<br/>(prisma migrate deploy on start)"]
  F --> I["Nightly: full Playwright"]
```

```mermaid
gitGraph
  commit id: "chore: init monorepo"
  branch feature/step-0-5-api-health
  commit id: "feat(api): health + socket ping"
  checkout main
  merge feature/step-0-5-api-health
  branch feature/step-2-4-order-hold
  commit id: "feat(orders): atomic batch hold"
  commit id: "test(orders): concurrent hold"
  checkout main
  merge feature/step-2-4-order-hold
  commit id: "docs: tick step 2.4"
```

Branch naming: `feature/step-<phase>-<n>-<slug>` · commits follow Conventional Commits (`feat`, `fix`, `test`, `docs`, `chore`, `refactor`).
