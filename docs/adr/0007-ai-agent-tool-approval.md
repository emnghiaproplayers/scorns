# 0007 · AI agent: free LLMs, tool calling, human approval for writes
- Status: Accepted
- Date: 2026-12-10

## Decision
Vercel AI SDK (`ToolLoopAgent`) with Gemini free tier as primary and Groq free tier as fallback. The agent only answers from tool results (menu, FAQ, oven board, own orders). Write actions (`prepareReservation`) require explicit user approval and call the same `OrderService` as the normal API. Rate limits, injection tests, PII masking, full logging, eval suite.

## Consequences
- + Zero cost, provider-agnostic, safe by design.
- − Free tiers have changing quotas; Gemini free-tier data may be used by Google to improve products → never send phone numbers/addresses to the model.
