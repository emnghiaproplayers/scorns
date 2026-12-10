# 16 · How Web and Mobile share code (without writing things twice)

What is shared vs. what is written per platform.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TB
  subgraph SHARED["✅ Shared 100% (write once)"]
    s1["Zod schemas & TS types<br/>@scorns/shared"]
    s2["Typed API client (Hono RPC)"]
    s3["Business rules<br/>@scorns/domain (price, points, scaler)"]
    s4["Socket event names & payload types"]
    s5["Translations vi/en<br/>@scorns/i18n"]
    s6["Design tokens<br/>@scorns/ui-tokens"]
    s7["TanStack Query hooks<br/>(useOvenBoard, useMyOrders…)"]
  end
  subgraph WEBONLY["🌐 Web only"]
    w1["Next.js pages & layouts"]
    w2["shadcn/ui components (div, button)"]
    w3["Tailwind classes"]
    w4["Cookies via /api rewrites"]
  end
  subgraph MOBONLY["📱 Mobile only"]
    m1["Expo Router screens"]
    m2["React Native components (View, Text, Pressable)"]
    m3["NativeWind classes"]
    m4["SecureStore session · push · deep links"]
  end
  SHARED --> WEBONLY
  SHARED --> MOBONLY
```

| Concern | Web (React DOM) | Mobile (React Native) | Shared? |
|---|---|---|---|
| Fetch oven board | `useOvenBoard()` | `useOvenBoard()` | ✅ same hook |
| Validate checkout form | `checkoutSchema` | `checkoutSchema` | ✅ |
| Format price `90.000 ₫` | `formatVnd()` | `formatVnd()` | ✅ |
| Render product card | `<div className="...">` | `<View className="...">` | ❌ (same tokens) |
| Navigation | `next/link` | `expo-router` `Link` | ❌ (similar API) |
| Store session | httpOnly cookie | SecureStore | ❌ |
