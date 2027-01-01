# 13 · Activity: Cost recalculation & Batch scaler

## 13.1 Ingredient price change → menu-wide margin update

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart TD
  A["Admin enters new pack price<br/>(e.g. butter 1 kg = 265,000đ)"] --> B{"What-if mode?"}
  B -- yes --> C["Compute in memory only<br/>(no DB write)"]
  B -- no --> D["TX: insert IngredientPrice<br/>insert AuditLog"]
  C --> E
  D --> E["Find recipes using this ingredient"]
  E --> F["For each recipe:<br/>batchCost = Σ qty × (1 + waste%) × unitCost"]
  F --> G["unitCost = batchCost ÷ yieldQty + packaging"]
  G --> H["margin% = (price − unitCost) ÷ price"]
  H --> I{"margin% < threshold (60%)?"}
  I -- yes --> J["Flag red on A11 · dashboard alert"]
  I -- no --> K["Show green"]
  J --> L["Suggest price that restores target margin<br/>price = unitCost ÷ (1 − target)"]
```

## 13.2 Batch scaler

```mermaid
flowchart LR
  A["Baker: I need 60 croissants"] --> B["factor = 60 ÷ yieldQty(24) = 2.5"]
  B --> C["For each ingredient:<br/>scaled = baseQty × factor"]
  C --> D{"Unit?"}
  D -- "G / ML, ≥ 10" --> E["round to 1"]
  D -- "G / ML, < 10" --> F["round to 0.5"]
  D -- PCS --> G["round up (ceil)"]
  E --> H["Printable sheet + total dough weight check"]
  F --> H
  G --> H
```

## 13.3 Domain functions (pure, unit-tested)

```mermaid
classDiagram
  class Money {
    +vnd(int) Money
    +add(Money) Money
    +multiply(number) Money
    +roundToDong() int
  }
  class CostingService {
    +unitCost(packPrice) number
    +recipeCost(recipe, prices) RecipeCost
    +raisePrice(prices, ingredientId, percent) PriceList
    +grossMargin(priceVnd, unitCostVnd) number
    +suggestedPrice(unitCostVnd, targetMargin) int
  }
  class BatchScaler {
    +scaleRecipe(recipe, wanted) ScaledLine[]
    +doughWeight(lines) number
    +roundQuantity(qty, unit) number
  }
  class ScaledLine {
    +ingredientName
    +unit
    +quantity
    +scaled
  }
  CostingService ..> Money
  BatchScaler ..> ScaledLine
```
