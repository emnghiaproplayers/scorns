# Accounts and free-tier limits

Plan step 0.1. **No secrets in this file**: values live in `.env` (git-ignored) and the hosting dashboards. Variable names are listed in [`.env.example`](../.env.example) and `apps/mobile/.env.example`.

Checked on **2026-12-12**. Providers change these often, so re-check before relying on a number.
"Official" means read on the provider's own page; "search" means taken from search results and **not verified**.

| # | Service | Used for | Free-tier limits that matter here | Source | Account | Needed at step |
|---|---|---|---|---|---|---|
| 1 | [GitHub](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | Code, CI | Public repo: standard GitHub-hosted runners are free. Private repos would get USD 12 of compute per month, 500 MB artifacts, 10 GB cache per repo. | Official | Ready | now |
| 2 | [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Web hosting | 100 GB fast data transfer, 1,000,000 function invocations, 4 CPU-hours active CPU, 360 GB-hours memory, 100 deployments per day. **Non-commercial use only** (search). | Official / search | Ready | now |
| 3 | [Render free](https://render.com/docs/free) | API hosting | 750 instance hours per workspace per month. Sleeps after 15 minutes without inbound traffic; waking takes about a minute. Local files are lost on restart. | Official | Ready | now |
| 4 | [Neon Free](https://neon.com/docs/introduction/free-plan) | PostgreSQL | 100 CU-hours per project per month, 1 GB storage per project, 10 branches, scales to zero after 5 minutes. | Search | Ready | now |
| 5 | [SePay Test mode](https://developer.sepay.vn/en/tien-ich-khac/test-mode/han-muc) | Simulated bank payments | 500 simulated transactions per day (resets 00:00 Vietnam time), 50 bank accounts, 50 webhooks, 50 API tokens. | Official | To create | 2.5 |
| 6 | [Google Cloud OAuth](https://support.google.com/cloud/answer/15549945) | Sign in with Google | In "Testing" status: up to 100 listed test users. Apps asking only for `openid email profile` are not held to that list. | Search | To create | 1.3 |
| 7 | [Google AI Studio (Gemini)](https://ai.google.dev/gemini-api/docs/rate-limits) | Primary AI model | Per project and per model (requests/minute, tokens/minute, requests/day). No fixed public table: read your own numbers in AI Studio. | Search | To create | 6.1 |
| 8 | [Groq](https://console.groq.com/docs/rate-limits) | Fallback AI model | Per organisation and per model. Third-party figures for larger models: about 30 requests/minute and 1,000/day. Read your own Limits page. | Search | To create | 6.1 |
| 9 | [Cloudinary Free](https://cloudinary.com/pricing) | Product images | 25 credits per month; 1 credit = 1,000 transformations, or 1 GB storage, or 1 GB bandwidth. | Official | To create | 2.1 |
| 10 | [Expo / EAS Free](https://expo.dev/pricing) | App builds, push | 15 Android and 15 iOS builds (page does not state the period), EAS Update 1,000 monthly users. Sending push notifications has no fee (search). | Official / search | To create | mobile phase |

## Rules

- Do not add a card to any of these accounts.
- Create each account at the step that needs it, then paste the values into `.env` and the dashboard yourself.
- `BETTER_AUTH_SECRET`, `INTERNAL_JOB_SECRET` and `REALTIME_TOKEN_SECRET` are random strings you generate locally; they need no account.
