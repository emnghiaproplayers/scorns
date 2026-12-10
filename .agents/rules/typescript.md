---
trigger: glob
globs: "**/*.ts, **/*.tsx"
description: TypeScript conventions for all packages and apps.
---

# TypeScript conventions

- `strict: true`, `noUncheckedIndexedAccess: true`. No `any`; use `unknown` and narrow it. No `@ts-ignore` (if truly needed, use `@ts-expect-error` with a reason).
- Infer types from Zod schemas (`z.infer<typeof schema>`). Do not hand-write duplicate interfaces for API payloads.
- Prefer `type` over `interface` unless you need declaration merging.
- Use named exports. Use default exports only where a framework requires them (Next.js pages/layouts, Expo Router screens).
- Make async code explicit: return `Promise<T>`, never leave floating promises (Biome rule).
- Money helpers: always use `@scorns/domain/money` (`formatVnd`, integer math). Never use floats for VND.
- Dates: use `date-fns` / `date-fns-tz` with `Asia/Ho_Chi_Minh` for display. Store and compare in UTC.
- File names `kebab-case`; React components `PascalCase`; constants `SCREAMING_SNAKE_CASE`.
- Keep functions short. Put a TSDoc comment on exported domain functions explaining the business rule in one sentence.
- Imports: use workspace packages (`@scorns/shared`, `@scorns/domain`…), never relative paths across packages.
