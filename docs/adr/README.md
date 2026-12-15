# Architecture Decision Records

Short records of *what we decided, why, and what we gave up*. New ADRs use the `write-adr` skill and the template below.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-postgresql-prisma-over-mongodb.md) | PostgreSQL + Prisma instead of MongoDB | Accepted |
| [0002](0002-separate-node-api.md) | Separate Node API (Hono + Socket.io) on Render | Accepted |
| [0003](0003-monorepo-nextjs-expo.md) | Turborepo monorepo with Next.js web + Expo app | Accepted |
| [0004](0004-adapters-for-external-services.md) | Adapters for payment, OTP, LLM, push, delivery | Accepted |
| [0005](0005-atomic-conditional-update-for-stock.md) | Atomic conditional UPDATE for stock holds | Accepted |
| [0006](0006-ledger-based-loyalty.md) | Ledger-based loyalty points | Accepted |
| [0007](0007-ai-agent-tool-approval.md) | AI agent: free LLMs, tool calling, human approval for writes | Accepted |
| [0008](0008-api-contract-in-shared-package.md) | API contract lives in a shared package | Accepted |
| [0009](0009-telegram-gateway-for-one-time-codes.md) | One-time codes on Telegram, not SMS | Accepted |

## Template

```md
# NNNN · Title
- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD

## Context
## Decision
## Consequences (+ / −)
## Alternatives considered
```
