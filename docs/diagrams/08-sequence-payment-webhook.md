# 08 · Payment webhook: idempotency & edge cases

The answer is always `200 {"success": true}` for a genuine delivery, even when nothing changes, so
SePay stops retrying. Staff tickets and points come with later steps.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TD
  A["SePay POST /webhooks/sepay"] --> B{"HMAC-SHA256 valid and<br/>timestamp within 5 minutes?"}
  B -- no --> B1["401"]
  B -- yes --> C["TX: INSERT webhook_event<br/>UNIQUE(provider, external_id)"]
  C -- "unique violation" --> C1["200 success · nothing changes"]
  C -- inserted --> D{"Money in AND memo contains SCN&lt;code&gt;<br/>of a known order?"}
  D -- no --> D1["200 success · event kept for review"]
  D -- yes --> P["INSERT payment"]
  P --> E{"Order status?"}
  E -- PENDING_PAYMENT --> F{"amount >= totalVnd?"}
  F -- no --> F1["Stays pending · money on record"]
  F -- yes --> G["order → PAID · history<br/>pickupDeadline = out time + 30 min"]
  E -- EXPIRED --> H{"Portions still free?<br/>(conditional UPDATE)"}
  H -- yes --> F
  H -- no --> H1["order → NEEDS_REFUND"]
  E -- "PAID or later" --> I["Status unchanged · extra money on record"]
  G --> J["After commit: socket event payment:received<br/>to the order's room"]
  J --> K["200 success"]
```

## Adapter contract

```mermaid
classDiagram
  class PaymentProvider {
    <<interface>>
    +name: string
    +intent(order) PaymentIntent
    +verify(headers, rawBody, now) boolean
    +parse(rawBody) IncomingPayment
  }
  class SepayProvider
  PaymentProvider <|.. SepayProvider
  class IncomingPayment {
    +externalId: string
    +incoming: boolean
    +amountVnd: int
    +content: string
  }
  PaymentProvider ..> IncomingPayment
```
