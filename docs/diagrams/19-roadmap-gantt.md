# 19 · Roadmap (6 weeks, solo)

Total ≈ 30 working days. Start date is a placeholder (Mon 14 Dec 2026). Shift everything once coding officially starts. Step numbers match `docs/plan.md` §13.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#EBCB8B','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','sectionBkgColor':'#F6EEDC','altSectionBkgColor':'#FBF7EE','taskBkgColor':'#D4A24C','taskBorderColor':'#6B4226','activeTaskBkgColor':'#B7793A','critBkgColor':'#9E3B2A','doneTaskBkgColor':'#5E6E45','gridColor':'#D9C6A5'}}}%%
gantt
  title Scorns MVP roadmap
  dateFormat YYYY-MM-DD
  excludes weekends
  section P0 Foundation
  0.1-0.3 Accounts, monorepo, CI         :p0a, 2026-12-14, 2d
  0.4-0.7 Tokens, API, Vercel, Expo      :p0b, after p0a, 2d
  section P1 Data & Auth
  1.1-1.2 Prisma schema, contracts       :p1a, after p0b, 1d
  1.3-1.6 Auth, OTP, mobile auth, i18n   :p1b, after p1a, 3d
  section P2 Ordering & Payment
  2.1-2.3 Products, menu, batches        :p2a, after p1b, 2d
  2.4-2.6 Order hold, SePay, expiry      :crit, p2b, after p2a, 3d
  2.7-2.8 Order board, guest checkout    :p2c, after p2b, 1d
  section P3 OvenDrop realtime
  3.1-3.3 Live board, kitchen, no-show   :crit, p3a, after p2c, 2d
  3.4-3.5 Mobile OvenDrop, push          :p3b, after p3a, 2d
  3.6 In-house delivery                  :p3c, after p3b, 1d
  section P4 Cost & Batch
  4.1-4.5 Ingredients→scaler             :p4, after p3c, 2d
  section P5 Loyalty
  5.1-5.5 Ledger, rewards, tiers         :p5, after p4, 2d
  section P6 AI Agent
  6.1-6.5 Agent, tools, approval, UI     :crit, p6, after p5, 3d
  section P7 Reheat QR
  7.1-7.2 Reheat page, QR, voucher       :p7, after p6, 1d
  section P8 Hardening
  8.1-8.6 E2E, k6, security, APK, docs   :p8, after p7, 3d
```
