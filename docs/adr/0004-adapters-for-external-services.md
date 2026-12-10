# 0004 · Adapters for payment, OTP, LLM, push, delivery
- Status: Accepted
- Date: 2026-12-10

## Context
Hard constraint: everything must be free. Real SMS, production payment gateways and delivery APIs cost money or need a registered business.

## Decision
Every external dependency sits behind an interface in `apps/api/src/adapters/`, selected by env var:

| Interface | MVP implementation | Future |
|---|---|---|
| `PaymentProvider` | `SepayProvider` (Test mode) | PayOS, SePay live |
| `OtpSender` | `DevOtpSender` (log + `/dev/otp-inbox`) | eSMS, Firebase |
| `LlmProvider` | Gemini (free) → Groq (free) fallback | any AI SDK provider |
| `PushSender` | Expo Push | FCM direct, Web Push |
| `DeliveryProvider` | `InHouseDelivery` | Ahamove sandbox |

Tests use `Fake*` implementations.

## Consequences
- + Demo works at zero cost; swapping to paid services = one new file + env change.
- + Great interview talking point (dependency inversion).
- − Slight extra abstraction.
