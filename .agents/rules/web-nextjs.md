---
trigger: glob
globs: "apps/web/**"
description: Rules for the Next.js 16 web app (storefront, admin, shipper, reheat).
---

# Web (apps/web)

- App Router. Customer routes live under `app/(shop)/...` with no language in the address: the `scorns-locale` cookie decides (next-intl, `vi` default and `en`), and the switch swaps text in place via `LocaleProvider`. Admin lives under `app/admin`, shipper under `app/shipper`, and the reheat page at `app/reheat/[slug]` (outside locale, minimal JS, reads `?lang=`).
- Folders under `src/`: `app/` (pages), `components/{ui,auth,layout,dev}`, `providers/` (Context), `services/` (API and auth clients), `utils/`, `i18n/`, `styles/`, `hooks/`. See `docs/learning/repo-structure.md`.
- Default to Server Components. Add `"use client"` only for interactivity (cart, socket, maps, forms, timers).
- Call the API through the typed Hono RPC client from `@scorns/shared` and relative `/api/*` URLs (Next.js `rewrites` proxy to Render, so cookies stay first-party). Never hard-code the Render URL in client code except for the Socket.io connection.
- Fetch with TanStack Query on the client; reuse shared query hooks.
- Forms: React Hook Form + `zodResolver(schemaFromShared)`.
- UI: shadcn/ui components themed with `@scorns/ui-tokens`. No raw hex colours in components. Respect `prefers-reduced-motion`.
- All visible text comes from i18n messages. Format prices with `formatVnd`.
- Private pages call `requireStaff()` or `requireAdmin()` (`services/server-session.ts`) at the top of the layout and of each page, so a visitor is redirected before anything is drawn. The API enforces the role on every request as well; the page check only keeps the page itself private.
- The reheat page must hit Lighthouse mobile Performance ≥ 95: no global providers, no heavy libraries, inline critical CSS, Web Audio + Wake Lock with feature detection.
- `/dev/*` routes render only when `DEMO_MODE=true`; otherwise `notFound()`.
- Accessibility: every interactive element is keyboard-reachable and has a label; images have alt text from i18n.
