# Ingredients and their price history

A new price is always a new row. The price of one gram, millilitre or piece is worked out from the latest row (pack price divided by pack size) and never stored, so there is only one place a price can be wrong.

Editable file: [drawio/44-sequence-ingredient-prices.drawio](drawio/44-sequence-ingredient-prices.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Admin
    participant W as Website
    participant A as API
    participant D as Database
    Note over U,D: Read the list
    U->>W: open Ingredients
    W->>A: GET /admin/ingredients?page=1
    A->>D: ingredients with their two newest prices
    A-->>W: current price and percent change
    Note over U,D: Enter a new price (the admin reads it off the supplier's invoice)
    U->>W: pack price, pack size, date
    W->>W: show the unit price while typing
    W->>A: POST /admin/ingredients/{id}/prices
    A->>A: admin only, whole numbers, date not in the future
    A->>D: BEGIN: insert price and audit line
    A-->>W: 201 the ingredient at its current price
```
