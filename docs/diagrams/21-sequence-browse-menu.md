# 21 · Sequence: browse the menu (step 1.2)

Use case "Browse menu & allergens" (`06-use-cases.md`). The website page itself arrives with step 2.2; today
`/dev/catalog` exercises the same path.

```mermaid
sequenceDiagram
  autonumber
  actor V as Visitor
  participant W as Web (Next.js)
  participant A as API (Hono)
  participant S as Catalog service
  participant D as PostgreSQL

  V->>W: Open the product list
  W->>A: GET /api/products?limit=50 (typed client, via proxy)
  A->>A: Validate the query with Zod
  alt invalid query
    A-->>W: 400 INVALID_INPUT
  else valid
    A->>S: listProducts(query)
    S->>D: Read active products, ordered by slug, limit + 1
    D-->>S: Rows with category and images
    S->>S: Check each row against productSchema
    S-->>A: items and nextCursor
    A-->>W: 200 JSON
    W-->>V: Names and prices in the current language
  end
```
