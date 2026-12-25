# 40 · Back office: who does what, and in which frame

The admin works in a dark sidebar frame with every page in it. Counter staff and shippers get a light top
bar with only their own pages; bakers switch between Kitchen and Bake schedule with two tabs on the page.
Actors are stadiums here because Mermaid has no UML use-case shape; the draw.io file uses the real ones.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
flowchart LR
  C(["👤 Counter staff"])
  B(["👤 Baker"])
  S(["👤 Shipper"])
  A(["👤 Admin"])

  subgraph SYS["Scorns back office"]
    direction TB
    O1("Watch the four order tables")
    O2("Move an order along")
    O3("Hand over by pickup code")
    O4("Assign a delivery to a shipper")
    K1("Start and take out a batch")
    K2("Plan bake batches")
    S1("See my deliveries")
    S2("Mark picked up and delivered")
    A1("Set delivery fees")
    A2("Add a shipper")
    A3("Manage products")
  end

  C --> O1 & O2 & O3 & O4
  B --> K1 & K2
  S --> S1 & S2
  A --> A1 & A2 & A3
  A -. "can also do all of these" .-> C & B & S
```
