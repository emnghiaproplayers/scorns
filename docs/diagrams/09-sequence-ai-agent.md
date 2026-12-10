# 09 · Sequence: AI agent with tool calling & approval

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','actorBkg':'#F6EEDC','actorBorder':'#6B4226','noteBkgColor':'#EBCB8B','noteTextColor':'#3B2A1E'}}}%%
sequenceDiagram
  autonumber
  actor U as Customer
  participant UI as Chat UI (web/app)
  participant AG as /agent/chat (API)
  participant L as LlmProvider<br/>Gemini → Groq
  participant T as Tools (services)
  participant DB as PostgreSQL
  participant ST as Staff room

  U->>UI: "Mấy giờ có croissant bơ nóng? Giữ giúp mình 2 cái"
  UI->>AG: POST messages (stream)
  AG->>AG: rate limit · length limit · injection screen · load session
  AG->>L: system prompt + history + tool schemas
  L-->>AG: call getOvenBoard({ product: "butter croissant" })
  AG->>T: getOvenBoard
  T->>DB: batches today
  T-->>AG: [{ batchId, outAt: 15:30, available: 7 }]
  AG->>L: tool result
  L-->>AG: call prepareReservation({ batchId, qty: 2 })  ⚠ needs approval
  AG-->>UI: stream text + approval card ("2 × Butter croissant · 15:30 · 90.000đ")
  alt User taps Confirm
    U->>UI: Confirm
    UI->>AG: approval granted (toolCallId)
    AG->>T: prepareReservation → OrderService.create (same path as POST /orders)
    T->>DB: atomic reserve + order PENDING_PAYMENT
    T-->>AG: { orderCode, payUrl }
    AG->>L: tool result
    L-->>AG: final answer
    AG-->>UI: "Đã giữ 2 cái, thanh toán trong 10 phút: [Pay]"
  else User taps Cancel / ignores
    AG-->>UI: "Okay, I won't reserve anything."
  end

  opt Complaint or unknown answer
    L-->>AG: call handoffToStaff({ summary, priority })
    AG->>DB: insert SupportTicket
    AG->>ST: emit ticket:created
    AG-->>UI: "Mình đã chuyển cho nhân viên, bạn chờ chút nhé"
  end
  opt Gemini error / quota
    AG->>L: retry once on Groq (same tools)
  end
  AG->>DB: save ChatMessage (provider, tokens, toolCalls)
```

## Guardrail pipeline

```mermaid
flowchart LR
  A["User message"] --> B["Rate limit<br/>20 msgs / 10 min"]
  B --> C["Max 1,000 chars"]
  C --> D["Injection heuristics<br/>(ignore previous..., system prompt...)"]
  D --> E["LLM with tools<br/>(max 5 steps)"]
  E --> F{"Write tool?"}
  F -- yes --> G["Require user approval"]
  F -- no --> H["Execute read tool<br/>(PII-masked result)"]
  G --> H
  H --> I["Answer grounded in tool output only"]
  I --> J["Log + token count"]
```
