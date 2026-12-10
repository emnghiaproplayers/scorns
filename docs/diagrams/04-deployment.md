# 04 · Deployment (all free tiers)

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  dev["💻 Developer<br/>Antigravity + pnpm"] -->|git push| gh["GitHub repo<br/>scorns"]

  subgraph GH["GitHub Actions"]
    ci["ci.yml<br/>lint · typecheck · unit · API tests<br/>(Neon branch DB)"]
    nightly["nightly-e2e.yml<br/>Playwright full suite"]
    sweep["jobs-sweep.yml<br/>every ~5 min → /internal/jobs/sweep"]
  end
  gh --> ci
  gh --> nightly

  subgraph VERCEL["Vercel Hobby"]
    webprod["web (production)<br/>main branch"]
    webprev["web (preview)<br/>per pull request"]
  end
  subgraph RENDER["Render Free"]
    apiprod["api web service<br/>spins down after 15 min idle"]
  end
  subgraph NEON["Neon Free"]
    dbmain[("main branch DB")]
    dbci[("ephemeral CI branches")]
  end
  subgraph EXPO["Expo / EAS"]
    apk["Android APK<br/>internal distribution"]
    expogo["Expo Go (dev)"]
  end

  gh -->|auto deploy| webprod
  gh -->|auto deploy PR| webprev
  gh -->|auto deploy main| apiprod
  ci --> dbci
  apiprod --> dbmain
  webprod -->|"rewrites /api/*"| apiprod
  sweep --> apiprod
  dev -->|eas build| apk
  dev --> expogo
```

## Environments

| Env | Web | API | DB | Payments | OTP |
|---|---|---|---|---|---|
| local | `localhost:3000` | `localhost:4000` | Docker Postgres or Neon dev branch | `webhook:simulate` / cloudflared → SePay Test | `DevOtpSender` + `/dev/otp-inbox` |
| preview | Vercel preview URL | shared Render API (staging later) | Neon `preview` branch | SePay Test | Dev |
| production (demo) | Vercel prod | Render | Neon `main` | SePay Test | Dev inbox visible because `DEMO_MODE=true` (so recruiters can try it) |
