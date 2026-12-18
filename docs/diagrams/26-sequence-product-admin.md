# 26 · Sequence: manage products with a photo and an audit line (step 2.1)

Use case "Manage products" (screen A07, `/admin/products`). Only the admin may use it; the API checks the
role on every `/admin/products`, `/admin/categories` and `/admin/uploads` route. A photo goes from the
browser straight to Cloudinary with parameters the API signed, so the secret never reaches the browser.
A price change writes one `AuditLog` row in the same transaction as the update.

```mermaid
sequenceDiagram
  autonumber
  actor O as Admin
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant C as Cloudinary
  participant D as PostgreSQL

  O->>W: Open /admin/products
  W->>A: GET /api/admin/products
  A->>A: requireRole ADMIN
  A->>D: Read all products, hidden ones too
  A-->>W: 200 list
  O->>W: Add or edit, choose a photo
  W->>A: POST /api/admin/uploads/sign
  A-->>W: cloudName, apiKey, timestamp, folder, signature
  W->>C: Upload the file with the signature
  C-->>W: https address of the photo
  O->>W: Save (names, description, price, allergens, reheat guide)
  W->>A: POST /api/admin/products or PATCH /api/admin/products/:id
  A->>A: Validate with Zod (both languages, price, https photos)
  alt price changed
    A->>D: Transaction: update product and insert AuditLog (before, after, actor)
  else other change
    A->>D: Update product
  end
  A-->>W: 200 or 201 the product
  W-->>O: Close the dialog, list refreshes
  Note over A,W: A customer or other staff role gets 403; a duplicate slug gets 409.
```

## Data: where the audit line lives

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : has
  PRODUCT ||--o{ PRODUCT_IMAGE : shows
  PRODUCT ||--o{ REHEAT_GUIDE : explains
  USER |o--o{ AUDIT_LOG : made
  BRANCH |o--o{ AUDIT_LOG : scopes
  AUDIT_LOG {
    string action "PRODUCT_PRICE_CHANGED"
    string entity "product"
    string entityId
    json before
    json after
  }
```
