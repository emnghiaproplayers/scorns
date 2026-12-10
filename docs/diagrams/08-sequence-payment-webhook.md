# 08 · Payment webhook: idempotency & edge cases

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TD
  A["SePay POST /webhooks/sepay"] --> B{"Signature / API key valid?"}
  B -- no --> B1["401 · log warning"]
  B -- yes --> C["INSERT webhook_event<br/>UNIQUE(provider, external_id)"]
  C -- "unique violation" --> C1["200 OK · already processed"]
  C -- inserted --> D{"Money in AND content matches SCN&lt;code&gt;?"}
  D -- no --> D1["200 OK · mark UNMATCHED<br/>ticket for staff review"]
  D -- yes --> E{"Order status?"}
  E -- PENDING_PAYMENT --> F{"amount ≥ totalVnd?"}
  F -- no --> F1["Keep pending · record partial payment<br/>ticket: underpaid"]
  F -- yes --> G["TX: insert Payment · order → PAID<br/>set pickupDeadline · EARN points"]
  E -- EXPIRED --> H{"Batch still has stock?<br/>(atomic re-reserve)"}
  H -- yes --> G
  H -- no --> H1["order → NEEDS_REFUND · ticket HIGH"]
  E -- "PAID / later" --> I["Duplicate transfer → record Payment<br/>ticket: refund extra"]
  G --> J["After commit: emit order:status-changed,<br/>oven:batch-updated, loyalty:points-changed"]
  J --> K["200 OK"]
```

## Adapter contract

```mermaid
classDiagram
  class PaymentProvider {
    <<interface>>
    +name: string
    +createPaymentIntent(order) PaymentIntent
    +verifyWebhook(headers, rawBody) boolean
    +parseWebhook(body) NormalizedTransaction
  }
  class SepayProvider
  class PayosProvider {
    <<future>>
  }
  class FakeProvider {
    <<tests only>>
  }
  PaymentProvider <|.. SepayProvider
  PaymentProvider <|.. PayosProvider
  PaymentProvider <|.. FakeProvider
  class NormalizedTransaction {
    +externalId: string
    +amountVnd: int
    +content: string
    +direction: IN|OUT
    +occurredAt: Date
  }
  PaymentProvider ..> NormalizedTransaction
```
