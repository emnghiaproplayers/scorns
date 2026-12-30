# Recipes

A recipe says how much of each ingredient one batch uses, never what it costs: prices stay in the price history. The whole recipe is saved at once, and the API leaves money out of what a baker is sent.

Editable file: [drawio/45-sequence-recipes.drawio](drawio/45-sequence-recipes.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Admin
    participant K as Baker
    participant W as Website
    participant A as API
    participant D as Database
    Note over U,D: The admin writes a recipe
    U->>W: yield, packaging, ingredient lines
    W->>A: PUT /admin/recipes/{productId}
    A->>A: admin only, whole numbers, no repeats
    A->>D: BEGIN: recipe, its lines, audit line
    A-->>W: 200 the saved recipe
    Note over U,D: A baker reads it
    K->>W: open the recipe
    W->>A: GET /admin/recipes/{productId}
    A->>D: recipe with ingredient names and units
    A-->>W: amounts and waste, no money
```
