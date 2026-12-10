# 🥐 Scorns

[![CI](https://github.com/emnghiaproplayers/scorns/actions/workflows/ci.yml/badge.svg)](https://github.com/emnghiaproplayers/scorns/actions/workflows/ci.yml)

Bakery commerce platform for an artisan pastry shop in Da Nang, Vietnam: **Next.js web**, **Expo mobile app**, **Node (Hono + Socket.io) API**, **PostgreSQL**.

> **Status:** foundations deployed (plan steps 0.2, 0.4–0.6): [web](https://scorns.vercel.app) · [API health](https://scorns-api-zqc3.onrender.com/health). No product features yet; see [`docs/plan.md`](docs/plan.md) §13.

## Highlights (planned MVP)
- **OvenDrop**: live oven board with batch countdowns and race-safe reservations (prepaid via VietQR).
- **Cost & Batch Scaler**: recipe costing, menu-wide margin alerts, gram-accurate batch scaling.
- **Loyalty ledger**: points, tiers, rewards, FIFO expiry.
- **AI counter assistant**: Gemini/Groq with tool calling and human approval for write actions.
- **QR reheat timer**: scan the box and follow a device-specific countdown.
- Bilingual UI (Vietnamese / English) and a vintage butter-and-cocoa design.

## Docs
| | |
|---|---|
| Plan (screens, data, roles, roadmap) | [`docs/plan.md`](docs/plan.md) |
| Diagrams (architecture, ERD, use cases, sequences…) | [`docs/diagrams/`](docs/diagrams/README.md) |
| Architecture decisions | [`docs/adr/`](docs/adr/README.md) |
| Deployment and CI/CD | [`docs/deployment.md`](docs/deployment.md) |
| Mobile primer for web developers | [`docs/learning/mobile-for-web-devs.md`](docs/learning/mobile-for-web-devs.md) |
| Test cases | [`docs/testing/test-cases.csv`](docs/testing/test-cases.csv) |
| AI agent instructions | [`AGENTS.md`](AGENTS.md), [`.agents/`](.agents) |

## Stack
pnpm + Turborepo · TypeScript · Next.js 16 · Tailwind v4 + shadcn/ui · Expo SDK 58 + NativeWind · Hono + Socket.io · Prisma 7 + PostgreSQL (Neon) · Better Auth · Vercel AI SDK · SePay (test) · Vitest · Playwright · Maestro · k6 · GitHub Actions · Vercel · Render.

## Getting started
Needs Node 24 LTS (see `.nvmrc`) and pnpm 12.

```bash
pnpm install
cp .env.example .env   # works with an empty DATABASE_URL until you connect Neon
pnpm dev               # web :3000, api :4000, Expo
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Database (after setting `DATABASE_URL` and `DIRECT_URL` in `.env`):

```bash
pnpm db:migrate
pnpm db:seed
```

On a real phone, `localhost` is the phone itself. Create `apps/mobile/.env` with
`EXPO_PUBLIC_API_URL=http://<your-computer-LAN-IP>:4000`, then run `pnpm --filter mobile start`
and scan the QR code with Expo Go.
