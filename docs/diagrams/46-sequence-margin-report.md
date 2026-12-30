# Margin report

The database adds up the cost of every product with a recipe in one query. What-if runs in the browser from the part of each cost that an ingredient makes up, so nothing is saved.

Editable file: [drawio/46-sequence-margin-report.drawio](drawio/46-sequence-margin-report.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Admin
    participant W as Website
    participant A as API
    participant D as Database
    Note over U,D: Opening the report
    U->>W: open Costing
    W->>A: GET /admin/costing
    A->>A: admin only
    A->>D: one query: current prices x recipe lines, per product
    A->>D: ingredients in use, products on sale
    A-->>W: cost, price and ingredient shares, lowest margin first
    Note over U,D: What if an ingredient cost more
    U->>W: pick an ingredient, move the slider
    W->>W: cost + share x percent, new margin, suggested price
```
