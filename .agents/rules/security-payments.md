---
trigger: model_decision
description: Security, auth, payments, OTP and privacy rules. Use when touching auth, roles, webhooks, payments, vouchers, points, personal data or the AI agent.
---

# Security, payments & privacy

- Authorization is checked in the API with `requireRole`. UI hiding is cosmetic only. Owner-only data (ingredient prices, costs, margins, audit logs) must never appear in responses for other roles: BAKER sees recipes without prices.
- Better Auth session cookies are httpOnly, Secure, SameSite=Lax, and served first-party via Next.js rewrites. Mobile uses SecureStore.
- OTP: 6 digits, 5 min expiry, max 3 sends per 10 min per phone, lock 15 min after 5 wrong attempts. Normalise VN numbers to E.164 (`+84`). Show codes only via `DevOtpSender` when `DEMO_MODE=true`.
- SePay webhook: verify the configured auth (API key / HMAC) using a constant-time comparison. Store the raw payload. Be idempotent. Match the order by `SCN<code>` in the transfer content **and** require amount ≥ total.
- Never trust client prices: recompute totals, delivery fee, voucher discount and points server-side.
- Vouchers: single use, enforced by an atomic update `WHERE used_at IS NULL`.
- Rate-limit login, OTP, order creation, redemption and agent chat (per IP and per user).
- Security headers (CSP, HSTS, X-Content-Type-Options), strict CORS (`WEB_ORIGIN` only), and request size limits.
- PII: mask phones in logs and in data sent to the LLM. Never send addresses or full phone numbers to Gemini or Groq (free-tier data may be used by the provider).
- Run `gitleaks` in CI; `.env*` is git-ignored except `.env.example`.
- Write an `AuditLog` row for price changes, point adjustments, role changes and refunds.
