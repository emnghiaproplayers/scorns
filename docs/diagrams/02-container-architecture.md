# 02 · Container & Module Architecture

What runs where, and the main modules inside the API.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TB
  subgraph CLIENTS["Clients"]
    direction LR
    subgraph WEB["apps/web · Next.js 16 on Vercel"]
      storefront["Storefront /[locale]/*"]
      admin["Admin /admin/*"]
      shipper["Shipper /shipper/*"]
      reheat["Reheat /reheat/[slug]<br/>(ultra-light)"]
      rewrites["rewrites: /api/* → Render<br/>(first-party cookies)"]
    end
    subgraph MOB["apps/mobile · Expo SDK 58"]
      tabs["Expo Router tabs:<br/>Oven · Orders · Rewards · Chat · Profile"]
      secure["SecureStore session"]
    end
  end

  subgraph API["apps/api · Node + Hono on Render"]
    direction TB
    http["HTTP layer<br/>Hono routes + Zod OpenAPI<br/>requireRole middleware"]
    rt["Realtime layer<br/>Socket.io rooms"]
    subgraph MODS["modules/"]
      direction LR
      m_auth["auth"]
      m_cat["catalog"]
      m_bake["bake"]
      m_ord["orders"]
      m_pay["payments"]
      m_del["delivery"]
      m_cost["costing"]
      m_loy["loyalty"]
      m_agent["agent"]
      m_sup["support"]
      m_noti["notifications"]
    end
    subgraph ADP["adapters/"]
      direction LR
      a_pay["PaymentProvider<br/>SepayProvider"]
      a_otp["OtpSender<br/>DevOtpSender"]
      a_llm["LlmProvider<br/>Gemini → Groq"]
      a_push["PushSender<br/>ExpoPush"]
      a_del["DeliveryProvider<br/>InHouse"]
    end
    jobs["jobs/<br/>sweepExpiredHolds · markNoShows · expirePoints · reconcileLedger"]
  end

  subgraph PKG["Shared packages (compiled into each app)"]
    direction LR
    p_shared["@scorns/shared<br/>Zod contracts, socket events"]
    p_domain["@scorns/domain<br/>pure business rules"]
    p_db["@scorns/db<br/>Prisma client"]
  end

  db[("Neon PostgreSQL")]

  storefront --> rewrites --> http
  admin --> rewrites
  shipper --> rewrites
  tabs -- "HTTPS + bearer" --> http
  storefront -. "WebSocket + realtime token" .-> rt
  admin -.-> rt
  tabs -.-> rt

  http --> MODS
  MODS --> ADP
  MODS --> rt
  jobs --> MODS
  MODS --> p_domain
  MODS --> p_db --> db
  http --> p_shared
  WEB --> p_shared
  MOB --> p_shared
```

## Request lifecycle (one HTTP call)

```mermaid
flowchart LR
  A["Client"] --> B["Hono route"]
  B --> C["Auth session<br/>(Better Auth)"]
  C --> D["requireRole()"]
  D --> E["Zod validate input"]
  E --> F["Service (module)"]
  F --> G["@scorns/domain rules"]
  F --> H["Prisma transaction"]
  H --> I[("Postgres")]
  F --> J["Emit socket event<br/>(after commit)"]
  F --> K["Zod-validated response"]
  K --> A
```
