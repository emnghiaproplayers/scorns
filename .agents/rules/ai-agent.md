---
trigger: glob
globs: "apps/api/src/services/agent/**, apps/api/src/adapters/llm/**, apps/web/**/assistant/**, apps/mobile/app/(tabs)/chat*"
description: Rules for building the customer-service AI agent with Vercel AI SDK, Gemini and Groq.
---

# AI agent

- Use Vercel AI SDK 7 (`ToolLoopAgent` / `streamText` with tools). Check the installed version's docs before coding.
- `LlmProvider` adapter: primary Gemini (`@ai-sdk/google`, free tier), fallback Groq. On a provider error or 429, retry once on the fallback with the same messages and tools. Record the provider used.
- System prompt (English source, answers in the user's language): you are Scorns' counter assistant; answer **only** from tool results and the FAQ; if unknown, say so and offer `handoffToStaff`; never invent products, prices or times; for severe allergies, advise confirming with staff; no medical advice; be warm and concise.
- Tools live in `services/agent/tools/*.ts`, each with a Zod input schema, and **call existing services** (no direct Prisma in tools):
  - read: `searchMenu`, `getProductInfo`, `getOvenBoard`, `searchFaq`, `getMyOrders`, `getOrderStatus`
  - write: `handoffToStaff` (no approval needed), `prepareReservation` (**requires user approval**; only creates the order after the user confirms in the UI).
- Max 5 tool steps per turn. Max input 1,000 chars. Rate limit 20 messages / 10 min per user or IP.
- Mask PII in tool outputs before they reach the model. Never include another user's data.
- Persist `ChatSession` / `ChatMessage` with tool calls, provider and token counts.
- Keep `evals/` updated: ~30 bilingual cases + 10 prompt-injection cases. `pnpm agent:eval` must be ≥ 90% before merging agent changes.
