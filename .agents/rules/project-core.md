---
trigger: always_on
description: Core invariants for every task in the Scorns repo (language, one-step workflow, free-tier, safety).
---

# Project core (always on)

- Speak Vietnamese to the developer. Write all code, comments, identifiers, commits, logs and technical docs in English. User-facing strings go to `packages/i18n` (vi + en).
- Follow `docs/plan.md` §13 strictly: one step per task, propose a plan, wait for approval, then implement, verify, and tick `[x]`.
- After each step, give a short Vietnamese explanation of what you did and why. For mobile code, compare it with web.
- Read the installed version in `package.json` and the matching official docs before using any library API. Never guess APIs.
- Free tier only. Ask before adding dependencies. Never add a service that needs a credit card.
- Never commit secrets. Update `.env.example` whenever you add a variable.
- Do not commit or push unless asked.
- Business invariants (AGENTS.md §6) are non-negotiable: integer VND, atomic stock updates, `transitionOrder()`, idempotent webhooks, points ledger, API-side authorization, agent write-approval.
