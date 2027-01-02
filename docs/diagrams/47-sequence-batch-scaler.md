# Batch scaler

The recipe is read once; every new number of pieces is worked out in the browser by the domain function, so nothing is saved and bakers are sent no prices.

Editable file: [drawio/47-sequence-batch-scaler.drawio](drawio/47-sequence-batch-scaler.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Baker or admin
    participant W as Website
    participant A as API
    participant D as Database
    U->>W: open a recipe, choose Scale batch
    W->>A: GET /admin/recipes/{productId}
    A->>A: admin or baker only
    A->>D: recipe lines and ingredients
    A-->>W: yield, amounts and units, no money for a baker
    Note over U,D: Any number of pieces
    U->>W: type 60
    W->>W: scaleRecipe: x 2.5, rounded by unit, total weight
    Note over U,D: On paper
    U->>W: Print weighing sheet
    W-->>U: one A4 page with a tick box per line
```
