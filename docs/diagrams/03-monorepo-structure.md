# 03 · Monorepo Structure & Package Dependencies

Arrows mean "imports from". Packages never import apps. `domain` has **zero** framework dependencies.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TB
  subgraph apps
    web["apps/web<br/>Next.js"]
    mobile["apps/mobile<br/>Expo"]
    api["apps/api<br/>Hono + Socket.io"]
  end
  subgraph packages
    shared["packages/shared<br/>Zod schemas · DTOs · socket contracts · constants"]
    domain["packages/domain<br/>costing · scaler · loyalty · order FSM · delivery zones · money"]
    db["packages/db<br/>Prisma schema · migrations · seed"]
    tokens["packages/ui-tokens<br/>vintage palette · typography"]
    i18n["packages/i18n<br/>vi.json · en.json"]
    config["packages/config<br/>tsconfig · biome"]
  end
  subgraph tests
    e2e["tests/e2e-web<br/>Playwright"]
    load["tests/load<br/>k6"]
    maestro["apps/mobile/.maestro<br/>Maestro"]
  end

  web --> shared
  web --> domain
  web --> tokens
  web --> i18n
  mobile --> shared
  mobile --> domain
  mobile --> tokens
  mobile --> i18n
  api --> shared
  api --> domain
  api --> db
  api --> i18n
  shared --> domain
  db -.-> config
  web -.-> config
  mobile -.-> config
  api -.-> config
  e2e -.-> web
  load -.-> api
  maestro -.-> mobile
```

## Folder tree (target)

```text
scorns/
├── apps/
│   ├── web/            app/[locale]/(shop) · app/[locale]/account · app/admin · app/shipper · app/reheat · app/dev
│   ├── mobile/         app/(tabs)/oven · orders · rewards · chat · profile ; .maestro/
│   └── api/            src/{modules,adapters,realtime,jobs,lib} ; src/modules/agent/evals/
├── packages/{shared,domain,db,ui-tokens,i18n,config}
├── tests/{e2e-web,load}
├── docs/{plan.md,diagrams,adr,learning,testing}
├── .agents/{rules,skills}
├── AGENTS.md · CLAUDE.md · turbo.json · pnpm-workspace.yaml · biome.json
└── .github/workflows/{ci.yml,nightly-e2e.yml,jobs-sweep.yml}
```
