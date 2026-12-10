# 0002 · Separate Node API (Hono + Socket.io) on Render
- Status: Accepted
- Date: 2026-12-10

## Context
Both the Next.js web and the Expo app need the same API. OvenDrop needs long-lived WebSocket connections; payment webhooks and scheduled jobs need a stable server. Vercel functions are serverless and cannot hold WebSockets.

## Decision
One **Node.js service** using **Hono** (HTTP, Zod-OpenAPI, typed RPC client) and **Socket.io** attached to the same HTTP server, deployed on **Render Free**. Next.js on Vercel is UI only and proxies `/api/*` via rewrites so auth cookies are first-party.

## Consequences
- + Single source of business rules for web, app and AI agent.
- + Typed client shared by web and mobile.
- − Render Free sleeps after 15 min idle (~1 min cold start) → wake before demos; jobs triggered externally (GitHub Actions schedule) + lazy expiry.
- − Socket.io cannot go through Vercel rewrites → short-lived realtime JWT, direct WSS to Render.

## Alternatives considered
Everything in Next.js route handlers + Pusher/Ably (less to deploy, but vendor realtime limits and server actions unusable from mobile); Express (familiar but less type-safe).
