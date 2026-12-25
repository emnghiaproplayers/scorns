# 05 · Entity Relationship Diagram (MVP)

Conventions: money = `Int` VND · time = `DateTime` UTC · bilingual text = `Json` `{vi,en}` · every table has `createdAt`/`updatedAt` (omitted below for space). Better Auth tables (`Session`, `Account`, `Verification`) are simplified.

## A. Users, catalog, baking, orders, payments, delivery

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#FBF7EE','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','tertiaryColor':'#F6EEDC'}}}%%
erDiagram
  Branch ||--o{ User : "employs (staff)"
  Branch ||--o{ BakeBatch : schedules
  Branch ||--o{ Order : receives
  Branch ||--o{ DeliveryZone : defines
  Branch ||--o{ StoreSetting : configures

  User ||--o{ Session : has
  User ||--o{ Account : "links (Google)"
  User ||--o{ Address : saves
  User ||--o{ PushToken : registers
  User ||--o{ Favorite : likes
  User ||--o{ Order : places

  Category ||--o{ Product : groups
  Product ||--o{ ProductImage : shows
  Product ||--o{ ReheatGuide : "explains reheating"
  Product ||--o{ BakeBatch : "is baked in"
  Product ||--o{ Favorite : "liked by"
  Product ||--o{ OrderItem : "sold as"

  BakeBatch ||--o{ OrderItem : "reserved/sold from"
  Order ||--|{ OrderItem : contains
  Order ||--o{ OrderStatusHistory : logs
  Order ||--o{ Payment : "paid by"
  Order ||--o| Delivery : "delivered via"
  User ||--o{ Delivery : "ships (shipper)"

  Branch {
    String id PK
    String name
    String address
    Float lat
    Float lng
    String timezone "Asia/Ho_Chi_Minh"
    Json openingHours
  }
  StoreSetting {
    String id PK
    String branchId FK
    String key UK "holdMinutes, pickupGraceMinutes, pointsPer10k..."
    Json value
  }
  User {
    String id PK
    String name
    String email UK "required by Better Auth; placeholder for phone-only accounts"
    Boolean emailVerified
    String image "nullable"
    String phoneNumber UK "nullable, E.164 +84..."
    Boolean phoneNumberVerified
    String role "CUSTOMER|COUNTER_STAFF|BAKER|SHIPPER|ADMIN"
    String locale "vi|en"
    String branchId FK "staff only"
    Boolean banned
    String banReason "nullable"
    DateTime banExpires "nullable"
  }
  Session {
    String id PK
    String userId FK
    String token UK
    DateTime expiresAt
  }
  Account {
    String id PK
    String userId FK
    String providerId "google|credential"
    String accountId
  }
  Verification {
    String id PK
    String identifier
    String value "OTP or token"
    DateTime expiresAt
  }
  Address {
    String id PK
    String userId FK
    String label
    String line
    Float lat
    Float lng
  }
  PushToken {
    String id PK
    String userId FK
    String token UK
    String platform "android|ios"
  }
  Favorite {
    String userId PK, FK
    String productId PK, FK
  }
  Category {
    String id PK
    String slug UK
    Json name
    Int sortOrder
  }
  Product {
    String id PK
    String categoryId FK
    String slug UK
    Json name
    Json description
    Int priceVnd
    Allergen[] allergens "GLUTEN|DAIRY|EGG|NUTS"
    Json storageNotes
    Boolean isActive
  }
  ProductImage {
    String id PK
    String productId FK
    String url
    Int sortOrder
  }
  ReheatGuide {
    String id PK
    String productId FK
    String device "AIR_FRYER|OVEN"
    Int temperatureC
    Int durationSec
    Json steps
  }
  BakeBatch {
    String id PK
    String branchId FK
    String productId FK
    Int quantity
    Int reservedQty
    Int soldQty
    DateTime scheduledOutAt
    DateTime startedAt
    DateTime outAt
    DateTime earlyReserveFrom
    DateTime publicReserveFrom
    String status "PLANNED|BAKING|OUT|SOLD_OUT|CANCELLED"
  }
  Order {
    String id PK
    String code UK "SCN7K3Q"
    String branchId FK
    String userId FK "nullable for guests"
    String guestName
    String guestPhone
    String channel "WEB|APP|AGENT|COUNTER"
    String fulfillment "PICKUP|DELIVERY"
    String status
    Int subtotalVnd
    Int shippingVnd "delivery fee, 0 for pick up"
    Int discountVnd
    Int totalVnd
    String usedVoucherId FK "voucher paying part of it"
    DateTime requestedAt "nullable, time the customer asked for"
    DateTime holdExpiresAt
    DateTime pickupDeadline "null for delivery"
    String pickupCode
  }
  OrderItem {
    String id PK
    String orderId FK
    String productId FK
    String bakeBatchId FK "nullable"
    Int quantity
    Int unitPriceVnd
    Json nameSnapshot
  }
  OrderStatusHistory {
    String id PK
    String orderId FK
    String fromStatus
    String toStatus
    String actorId "user or system"
    DateTime at
  }
  Payment {
    String id PK
    String orderId FK
    String provider "SEPAY"
    String providerTxnId UK
    Int amountVnd
    String status "SUCCEEDED|REFUNDED"
    Json rawPayload
    DateTime paidAt
  }
  WebhookEvent {
    String id PK
    String provider
    String externalId UK "unique per provider"
    Json payload
    DateTime processedAt
  }
  DeliveryZone {
    String id PK
    String branchId FK
    Float fromKm
    Float toKm
    Int feeVnd
  }
  Delivery {
    String id PK
    String orderId FK, UK
    String shipperId FK "nullable until assigned"
    String status "PENDING|ASSIGNED|ON_THE_WAY|DELIVERED"
    String addressText
    Float lat
    Float lng
    Float distanceKm
    String contactName
    String contactPhone
    String note "nullable, from the customer"
    String deliveredNote "nullable, from the shipper"
    DateTime assignedAt
    DateTime pickedUpAt
    DateTime deliveredAt
  }
```

## B. Costing, loyalty, AI & support, audit

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#FBF7EE','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','tertiaryColor':'#F6EEDC'}}}%%
erDiagram
  Product ||--o| Recipe : "made by"
  Recipe ||--|{ RecipeItem : lists
  Ingredient ||--o{ RecipeItem : "used in"
  Ingredient ||--o{ IngredientPrice : "price history"

  User ||--o| LoyaltyAccount : owns
  LoyaltyAccount ||--o{ PointTransaction : "ledger lines"
  LoyaltyAccount ||--o{ Redemption : makes
  Reward ||--o{ Redemption : "redeemed as"
  Redemption ||--o| Voucher : issues
  Redemption ||--o| EarlyAccessPass : issues
  User ||--o{ Voucher : holds
  Order ||--o{ PointTransaction : "earns/reverses"
  Voucher |o--o{ Order : "pays (expired orders keep the link)"

  User ||--o{ ChatSession : chats
  ChatSession ||--|{ ChatMessage : contains
  ChatSession ||--o{ SupportTicket : "escalates to"
  SupportTicket ||--|{ TicketMessage : contains
  User ||--o{ SupportTicket : "assigned (staff)"
  User ||--o{ AuditLog : performs

  Recipe {
    String id PK
    String productId FK, UK
    Int yieldQty "pieces per batch"
    Int packagingCostVnd "per piece"
    Int version
  }
  RecipeItem {
    String id PK
    String recipeId FK
    String ingredientId FK
    Decimal quantity "in base unit per batch"
    Decimal wastePct
  }
  Ingredient {
    String id PK
    String name
    String baseUnit "G|ML|PCS"
    Decimal currentUnitCostVnd "per base unit"
  }
  IngredientPrice {
    String id PK
    String ingredientId FK
    Int packPriceVnd
    Decimal packSize "in base unit"
    DateTime effectiveFrom
    String createdById FK
  }
  LoyaltyAccount {
    String id PK
    String userId FK, UK
    Int pointsBalance "cache of ledger sum"
    String tier "BRONZE|SILVER|GOLD"
    Int lifetimeSpendVnd
  }
  PointTransaction {
    String id PK
    String accountId FK
    Int delta "+earn / -redeem"
    String type "EARN|REDEEM|EXPIRE|ADJUST|REVERSAL"
    String orderId FK "unique with type EARN"
    String redemptionId FK
    Int remaining "for FIFO expiry"
    DateTime expiresAt
    String note
  }
  Reward {
    String id PK
    String type "VOUCHER|FREE_ITEM|EARLY_ACCESS_PASS"
    Json name
    Int costPoints
    Int valueVnd
    String productId FK
    Int validDays
    Boolean isActive
  }
  Redemption {
    String id PK
    String accountId FK
    String rewardId FK
    Int pointsSpent
  }
  Voucher {
    String id PK
    String code UK
    String userId FK "nullable (guest no-show refund by phone)"
    String phone
    String type "AMOUNT|PERCENT|FREE_ITEM"
    Int value
    String productId FK
    Int minSpendVnd
    String source "REDEMPTION|NO_SHOW_REFUND|REHEAT_QR|MANUAL"
    DateTime expiresAt
    DateTime usedAt "cleared if the order expires unpaid"
  }
  EarlyAccessPass {
    String id PK
    String userId FK
    DateTime validUntil
  }
  ChatSession {
    String id PK
    String userId FK "nullable"
    String guestKey
    String locale
  }
  ChatMessage {
    String id PK
    String sessionId FK
    String role "user|assistant|tool"
    Text content
    Json toolCalls
    String provider "gemini|groq"
    Int inputTokens
    Int outputTokens
  }
  SupportTicket {
    String id PK
    String sessionId FK
    String userId FK
    String orderId FK
    String assigneeId FK
    String status "OPEN|IN_PROGRESS|RESOLVED"
    String priority "LOW|NORMAL|HIGH"
    String summary
  }
  TicketMessage {
    String id PK
    String ticketId FK
    String authorId FK
    Text body
  }
  FaqEntry {
    String id PK
    Json question
    Json answer
    String[] tags
  }
  AuditLog {
    String id PK
    String actorId FK
    String action "PRICE_CHANGED|POINTS_ADJUSTED|ROLE_CHANGED..."
    String entity
    String entityId
    Json before
    Json after
  }
```

## Key constraints (enforced in DB, not just code)

| Constraint | Why |
|---|---|
| `CHECK (reserved_qty + sold_qty <= quantity)` on `BakeBatch` | Last line of defence against overselling |
| `UNIQUE (provider, external_id)` on `WebhookEvent` | Idempotent webhooks |
| `UNIQUE (provider_txn_id)` on `Payment` | No double payment |
| Partial `UNIQUE (order_id) WHERE type = 'EARN'` on `PointTransaction` | Never award points twice |
| `CHECK (points_balance >= 0)` on `LoyaltyAccount` | Race-safe redemption |
| `UNIQUE (code)` on `Voucher`, `Order` | Human-readable codes |
| Index `(branch_id, scheduled_out_at)` on `BakeBatch` | Fast oven board |
| Index `(status, hold_expires_at)` on `Order` | Fast sweep job |
