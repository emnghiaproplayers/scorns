# 38. Customer pages: menu paging and what the oven board offers

The customer side after step 3.7b. Menu filters and page numbers are part of the address. The oven
board leaves out a batch that is past its time and was never started (`isOverdue`), and the API
refuses to hold portions from one.

## Menu: filter and page

```mermaid
sequenceDiagram
  actor C as Customer
  participant W as Web (menu page)
  participant A as API
  C->>W: Picks a category, an allergen or a page number (a link)
  W->>A: GET /categories
  loop until nextCursor is null
    W->>A: GET /products?exclude=...&cursor=...
    A-->>W: items, nextCursor
  end
  W->>W: Count per category, keep the chosen one, cut 9 for this page
  W-->>C: Filters on the left, 9 products, page numbers (no reload)
```

## Oven board: late batches

```mermaid
sequenceDiagram
  actor C as Customer
  actor B as Baker
  participant W as Web
  participant A as API
  participant DB as Postgres
  C->>W: Opens the oven board
  W->>A: GET /oven
  A->>DB: Today's batches
  A->>A: Drop PLANNED batches whose time has passed
  A-->>W: Batches still on offer
  W-->>C: Cards with status, price, time and portions left
  alt Cart still holds a late batch
    C->>W: Confirms the hold
    W->>A: POST /orders
    A->>DB: Conditional UPDATE (late PLANNED batch does not match)
    A-->>W: 409 BATCH_CLOSED
  end
  B->>A: Start baking the late batch
  A-->>W: oven:batch-updated (socket)
  W->>A: GET /oven
  A-->>W: The batch is back on offer
```
