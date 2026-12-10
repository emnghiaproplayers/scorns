# 0003 · Turborepo monorepo with Next.js web + Expo app
- Status: Accepted
- Date: 2026-12-10

## Context
Need web + mobile without writing logic twice, solo, in ~6 weeks, and the developer has never built mobile.

## Decision
**pnpm + Turborepo monorepo.** `apps/web` (Next.js, full storefront + admin), `apps/mobile` (Expo Router, customer screens only), `apps/api`. Shared `packages/shared` (Zod contracts, socket events), `packages/domain` (pure rules), `packages/ui-tokens`, `packages/i18n`.

## Consequences
- + Contracts, rules, hooks, translations, tokens written once.
- + Real native app (push, deep links) — strong CV signal.
- − UI components are still written per platform (DOM vs React Native).
- − iOS push and store publishing cost money → Android APK for the demo.

## Alternatives considered
PWA only (cheapest, weak iOS push, no store presence); Capacitor (wraps web, less native feel); Expo for everything (too much for 6 weeks).
