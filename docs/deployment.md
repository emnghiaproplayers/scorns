# Deployment

## Live environment
| Part | Host | URL |
|---|---|---|
| Web (Next.js) | Vercel Hobby, project `scorns` | https://scorns.vercel.app |
| API (Hono + Socket.io) | Render Free, workspace `scorns`, service `scorns-api`, Singapore | https://scorns-api-zqc3.onrender.com |
| Database | Neon Free, project `purple-lab-10927167`, branch `production`, Singapore | secret |

Health check: `/health` on the API, or `/api/health` through the web proxy.

Local development uses a separate Neon branch, `dev` (copied from `production`), so that new
migrations and seed data are tried there first. Only the local `.env` points at it; Render keeps
pointing at `production`.

## How a change reaches production
1. Push or merge to `main`.
2. **CI**, job `verify` in `.github/workflows/ci.yml`: lint, typecheck, tests, i18n check, build,
   migrations and seed against a throwaway Postgres, and an Android bundle.
3. **CD**, job `deploy` in the same workflow, only for `main` and only if `verify` passed: it calls the
   Render deploy hook for that commit, waits until `/health` reports it, then runs the smoke check.
   The Render build also runs `prisma migrate deploy` and the seed on Neon.
4. Vercel deploys the web app on every push, and creates a preview URL for each pull request.
   Vercel does not wait for GitHub Actions.

One-time setup: in Render, open the `scorns-api` service, *Settings → Deploy Hook*, and copy the URL.
Store it in GitHub as the repository secret `RENDER_DEPLOY_HOOK_URL` (*Settings → Secrets and variables →
Actions*). The URL is a secret: whoever has it can deploy. Auto-deploy stays off on Render.

## Checking a deploy by hand
`pnpm smoke` checks that the API reaches the database, lists the catalog, refuses bad input, serves
`/docs`, and that the website opens and reaches the API. Add `--version <sha>` to require a version.

A workflow cannot simply wait for Render's own auto-deploy: with `checksPass`, Render waits for every
check on the commit, so the two would wait for each other. That is why the workflow starts the deploy.

## Environment variables
| Where | Name | Notes |
|---|---|---|
| Render | `DATABASE_URL` | Neon **pooled** connection string (secret) |
| Render | `DIRECT_URL` | Neon **direct** connection string, used by migrations (secret) |
| Render | `WEB_ORIGIN` | Comma-separated origins allowed to open a socket |
| Render | `NODE_ENV`, `NODE_VERSION` | Set by `render.yaml` |
| GitHub | `RENDER_DEPLOY_HOOK_URL` | Repository secret used by the `deploy` job (secret) |
| Vercel | `API_ORIGIN` | API base URL. Baked into the rewrites at build time: redeploy after changing it |
| Vercel | `DEMO_MODE` | `true` enables `/dev/*` |
| `apps/mobile/.env` | `EXPO_PUBLIC_API_URL` | API base URL used by the phone |

Secrets live only in the host dashboards and the local `.env` (ignored by git).

## Troubleshooting
- **First request is slow:** the free Render instance sleeps after 15 minutes and takes about a
  minute to wake up. Open `/health` before a demo.
- **Build fails in `check-database-url`:** the named variable does not contain a connection string.
  Paste the value itself, without quotes or the `NAME=` prefix.
- **`corepack enable` fails on Render:** do not add it; Render ships pnpm and it switches to the
  version in `packageManager`.
