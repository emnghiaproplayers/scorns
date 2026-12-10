# 15 · Screen Flow / Sitemap

IDs match `docs/plan.md` §7.

## 15.1 Web storefront (customer)

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  W01["W01 Home"] --> W02["W02 Menu"]
  W01 --> W04["W04 OvenDrop board"]
  W02 --> W03["W03 Product detail"]
  W04 --> W03
  W03 -- "Add to cart" --> W05["W05 Cart"]
  W03 -- "Reserve batch" --> W06["W06 Checkout"]
  W05 --> W06
  W06 -- "guest: OTP" --> W06
  W06 --> W07["W07 VietQR pay"]
  W07 -- "webhook ✓" --> W08["W08 Order tracking"]
  W01 --> W09["W09 Login"]
  W09 --> W10["W10 Account"]
  W10 --> W11["W11 My orders"]
  W10 --> W12["W12 Points & tier"]
  W12 --> W13["W13 Rewards"]
  W13 -- "voucher" --> W05
  W11 --> W08
  W01 -. "floating" .-> W14["W14 AI chat"]
  W14 -- "approval card" --> W07
  QR["📦 QR on box"] --> W15["W15 Reheat timer"]
  W15 -- "re-order voucher" --> W03
  W01 --> W16["W16 About / Policies"]
```

## 15.2 Back office (role-gated)

```mermaid
flowchart TB
  A01["A01 Staff login"] --> R{"role"}
  R -- OWNER --> A02["A02 Dashboard"]
  R -- COUNTER_STAFF --> A03["A03 Order board"]
  R -- BAKER --> A06["A06 Kitchen display"]
  R -- SHIPPER --> S01["S01 My deliveries"]

  A02 --> A03
  A02 --> A05["A05 Bake schedule"]
  A02 --> A07["A07 Products"]
  A02 --> A08["A08 Ingredients"]
  A02 --> A11["A11 Costing & margins"]
  A02 --> A12["A12 Customers & points"]
  A02 --> A13["A13 Rewards"]
  A02 --> A14["A14 Support inbox"]
  A02 --> A15["A15 Delivery"]
  A02 --> A16["A16 Staff"]
  A02 --> A17["A17 Settings"]
  A02 --> A18["A18 AI logs"]

  A03 --> A04["A04 Order detail"]
  A03 --> A14
  A03 --> A15
  A06 --> A05
  A06 --> A10["A10 Batch scaler"]
  A07 --> A09["A09 Recipe"]
  A09 --> A10
  A08 --> A11
  S01 --> S02["S02 Delivery detail"]
```

## 15.3 Mobile app (Expo Router)

```mermaid
flowchart LR
  M01["M01 Language & intro"] --> M02["M02 Login"]
  M02 --> TABS
  M01 -- "skip (guest)" --> TABS
  subgraph TABS["Bottom tabs"]
    direction TB
    M03["M03 Oven (home)"]
    M07["M07 Orders"]
    M08["M08 Rewards"]
    M09["M09 Chat"]
    M10["M10 Profile"]
  end
  M03 --> M04["M04 Product + reserve"]
  M04 --> M05["M05 Cart & checkout"]
  M05 --> M06["M06 VietQR + open bank app"]
  M06 -- "paid" --> M07
  M09 -- "approval card" --> M06
  PUSH["🔔 Push: batch out / order ready"] --> M07
  PUSH --> M03
```
