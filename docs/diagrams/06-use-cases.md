# 06 · Use Case Diagrams

Mermaid has no native UML use-case shape, so actors are drawn as stadiums on the left and use cases as rounded boxes inside the system boundary. Dotted arrows = `«include»` / `«extend»`.

## 6.1 Customer-side (Guest + Customer)

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  G(["👤 Guest"])
  C(["👤 Customer"])
  AI(["🤖 AI Agent"])
  PAY(["🏦 SePay"])
  C -. "inherits all Guest use cases" .-> G

  subgraph SYS["Scorns (customer side)"]
    direction TB
    UC1("Browse menu & allergens")
    UC2("Watch live OvenDrop board")
    UC3("Reserve from a bake batch")
    UC4("Place pickup/delivery order")
    UC5("Pay via VietQR")
    UC6("Verify phone by OTP")
    UC7("Track order status")
    UC8("Chat with AI assistant")
    UC9("Ask AI to reserve for me")
    UC10("Confirm AI-prepared reservation")
    UC11("Scan QR & follow reheat timer")
    UC12("Sign in with Gmail / phone")
    UC13("Earn points & level up tier")
    UC14("Redeem rewards (voucher, free item, early pass)")
    UC15("Reserve early (Gold / pass)")
    UC16("Get push when favourite is out of the oven")
    UC17("Escalate to staff")
  end

  G --> UC1
  G --> UC2
  G --> UC3
  G --> UC4
  G --> UC7
  G --> UC8
  G --> UC11
  C --> UC12
  C --> UC13
  C --> UC14
  C --> UC15
  C --> UC16

  UC3 -. include .-> UC5
  UC4 -. include .-> UC5
  UC4 -. "extend (phone not verified)" .-> UC6
  UC8 -. extend .-> UC9
  UC9 -. include .-> UC10
  UC10 -. include .-> UC3
  UC8 -. extend .-> UC17
  UC15 -. extend .-> UC3
  UC5 --- PAY
  UC8 --- AI
```

## 6.2 Staff-side (Counter, Baker, Shipper, Owner)

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  CS(["🧾 Counter staff"])
  BK(["👩‍🍳 Baker"])
  SH(["🛵 Shipper"])
  OW(["👑 Owner"])
  OW -. "can do everything staff can" .-> CS
  OW -.-> BK

  subgraph SYS["Scorns (back office)"]
    direction TB
    S1("Manage live order board")
    S2("Hand over order with pickup code")
    S3("Create counter sale")
    S4("Answer AI-escalated tickets")
    S5("Assign delivery to shipper")
    B1("Schedule bake batches")
    B2("Start baking / mark out of oven")
    B3("View batch scaler (grams)")
    H1("See my deliveries")
    H2("Mark picked up / delivered")
    O1("Manage products, images, reheat guides, QR")
    O2("Update ingredient prices")
    O3("Edit recipes (BOM)")
    O4("Review menu margins & what-if")
    O5("Configure loyalty, rewards, zones, settings")
    O6("Adjust customer points (with reason)")
    O7("Manage staff accounts & roles")
    O8("Review AI conversation logs & audit log")
  end

  CS --> S1
  CS --> S2
  CS --> S3
  CS --> S4
  CS --> S5
  BK --> B1
  BK --> B2
  BK --> B3
  SH --> H1
  SH --> H2
  OW --> O1
  OW --> O2
  OW --> O3
  OW --> O4
  OW --> O5
  OW --> O6
  OW --> O7
  OW --> O8
  O2 -. "triggers recalculation" .-> O4
  B2 -. "notifies customers" .-> S1
```
