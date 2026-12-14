# 18 · CI/CD Pipeline & Git workflow

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  A["feature branch"] -->|push + pull request| B["CI: job verify"]
  A -->|pull request| P["Vercel preview URL"]
  B --> B1["lint, typecheck, tests, i18n, build"]
  B1 --> B2["migrate + seed a throwaway Postgres"]
  B2 --> B3["bundle the Android app"]
  B3 --> C{"All green?"}
  C -- no --> X["block merge"]
  C -- yes --> F["Squash merge to main"]
  F --> G["Vercel deploys web"]
  F --> V["CI again on main"]
  V --> H["CD: job deploy<br/>Render deploy hook"]
  H --> R["Render builds, migrates, seeds"]
  R --> S["wait for the new version, then smoke check"]
```

## Delivery of one commit

```mermaid
sequenceDiagram
  autonumber
  actor Dev as Developer
  participant GH as GitHub
  participant A as GitHub Actions
  participant R as Render
  participant API as Live API

  Dev->>GH: Merge pull request into main
  GH->>A: Start CI (job verify)
  A->>A: Lint, typecheck, tests, build
  alt a check fails
    A-->>Dev: Run is red, nothing is deployed
  else all green
    A->>R: Call the deploy hook with the commit
    R->>R: Build, migrate, seed
    loop until the new version answers
      A->>API: GET /health
    end
    A->>API: Smoke checks (catalog, docs, web proxy)
    A-->>Dev: Run is green, or red with the failed check
  end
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
