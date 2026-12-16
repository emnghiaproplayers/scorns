# 27 · Sequence: browse the menu with filters and open a product (step 2.2)

Use case "Browse the menu" (screens W02 `/menu` and W03 `/menu/[slug]`). The pages are drawn on the web
server so search engines read them. Filters are plain links: each filter has its own address, and
picking one is an in-app navigation, not a full reload. The API leaves out products that contain an
excluded allergen.

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant B as Browser
  participant W as Web server (Next.js)
  participant A as API (Hono)
  participant D as PostgreSQL

  C->>B: Open /menu
  B->>W: GET /menu
  W->>A: GET /categories and GET /products?limit=50 (cached up to 30 s)
  A->>D: Read categories and products on sale
  A-->>W: Lists
  W-->>B: HTML with cards, filters, title and description
  C->>B: Press "Gluten" under "Free from"
  B->>W: Soft navigation to /menu?exclude=GLUTEN (no reload)
  W->>A: GET /products?exclude=GLUTEN
  A->>D: Products where allergens do not contain GLUTEN
  A-->>W: Filtered list
  W-->>B: New cards, same page keeps running
  C->>B: Press "Details" on a card
  B->>W: GET /menu/butter-croissant
  W->>A: GET /products/butter-croissant
  alt product is on sale
    A-->>W: Product with allergens, storage and reheat guide
    W-->>B: HTML with JSON-LD for search engines
  else unknown or hidden
    A-->>W: 404
    W-->>B: Shop 404 page (status 404)
  end
```

## Decision: what the filters mean

```mermaid
flowchart TD
  A[Open /menu] --> B{category in address?}
  B -- yes and known --> C[Only that category]
  B -- no or unknown --> D[All categories]
  C --> E{exclude in address?}
  D --> E
  E -- yes --> F[Drop every product that contains any listed allergen]
  E -- no --> G[Keep all]
  F --> H[Show cards]
  G --> H
  H --> I{any card left?}
  I -- no --> J[Say nothing matches, offer Clear filters]
```
