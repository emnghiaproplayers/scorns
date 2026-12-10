# 01 · System Context

Scorns as a black box: who uses it and which external services it talks to.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE','fontFamily':'Georgia, serif'}}}%%
flowchart LR
  guest(["👤 Guest"])
  customer(["👤 Customer"])
  staff(["👥 Counter staff / Baker / Shipper"])
  owner(["👑 Owner"])

  subgraph SCORNS["🥐 Scorns Platform"]
    direction TB
    web["Web app<br/>(storefront + admin + shipper + reheat)"]
    mobile["Mobile app<br/>(Expo, customers)"]
    api["Scorns API<br/>(Hono + Socket.io)"]
    db[("PostgreSQL<br/>Neon")]
    web <--> api
    mobile <--> api
    api <--> db
  end

  sepay["🏦 SePay (Test mode)<br/>bank-transfer webhooks"]
  vietqr["VietQR image"]
  llm["🤖 Gemini (primary)<br/>Groq (fallback)"]
  cloud["🖼 Cloudinary<br/>product images"]
  push["🔔 Expo Push Service"]
  osm["🗺 OpenStreetMap<br/>tiles + Nominatim"]
  google["🔑 Google OAuth"]
  gha["⏰ GitHub Actions schedule<br/>(job trigger)"]

  guest --> web
  guest --> mobile
  customer --> web
  customer --> mobile
  staff --> web
  owner --> web

  api -- "create payment intent" --> vietqr
  sepay -- "webhook: money in" --> api
  api -- "chat + tool calling" --> llm
  web -- "signed upload" --> cloud
  api -- "send notifications" --> push
  push --> mobile
  web -- "map tiles, geocode" --> osm
  api -- "sign in with Google" --> google
  gha -- "POST /internal/jobs/sweep" --> api
```
