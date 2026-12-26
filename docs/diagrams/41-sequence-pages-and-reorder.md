# Paged lists, My orders and one-tap reorder

Growing lists are cut by the server; today's lists, which update live, are cut in the browser. Reordering reads today's oven board once and only fills the cart: stock is checked again when the order is placed.

Editable file: [drawio/41-sequence-pages-and-reorder.drawio](drawio/41-sequence-pages-and-reorder.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Customer or admin
    participant W as Website
    participant A as API
    participant D as Database
    Note over U,D: A list that keeps growing: products, my orders, staff
    U->>W: open page 2
    W->>A: GET ...?page=2&pageSize=10
    A->>D: rows with skip and take, and a count
    A-->>W: items and total
    Note over U,D: Order again
    U->>W: tap Order again
    W->>A: GET /oven
    A-->>W: today's batches
    W->>W: planReorder: earliest open batch per product
    W-->>U: cart filled, missing items named
```
