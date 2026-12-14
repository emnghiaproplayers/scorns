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
2. GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, tests, i18n check, build,
   migrations and seed against a throwaway Postgres, and an Android bundle.
3. Render deploys the API **only after those checks pass** (`autoDeployTrigger: checksPass` in
   `render.yaml`). The build also runs `prisma migrate deploy` and the seed on Neon.
4. Vercel deploys the web app on every push, and creates a preview URL for each pull request.
   Vercel does not wait for GitHub Actions.

## Checking a deploy
After a merge, run `pnpm smoke --version <merged commit sha>`. It checks that the API runs that version,
reaches the database, lists the catalog, refuses bad input, serves `/docs`, and that the website opens
and reaches the API.

This is **not** wired into GitHub Actions on push. With `autoDeployTrigger: checksPass`, Render waits for
every check on a commit before deploying, so a check that waits for the deploy would block it for ever.
Running it in Actions needs the workflow to start the deploy itself (a Render deploy hook kept as a
repository secret, with auto-deploy switched off).

## Environment variables
| Where | Name | Notes |
|---|---|---|
| Render | `DATABASE_URL` | Neon **pooled** connection string (secret) |
| Render | `DIRECT_URL` | Neon **direct** connection string, used by migrations (secret) |
| Render | `WEB_ORIGIN` | Comma-separated origins allowed to open a socket |
| Render | `NODE_ENV`, `NODE_VERSION` | Set by `render.yaml` |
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
