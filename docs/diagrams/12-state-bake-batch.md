# 12 · Bake Batch State Machine & Reservation Timeline

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#F6EEDC','primaryTextColor':'#3B2A1E','primaryBorderColor':'#8C5A35','lineColor':'#6B4226','secondaryColor':'#EBCB8B','tertiaryColor':'#FBF7EE'}}}%%
stateDiagram-v2
  [*] --> PLANNED: baker schedules (qty, scheduledOutAt)
  PLANNED --> BAKING: "Start baking"
  PLANNED --> CANCELLED: cancelled (refund vouchers for holds)
  BAKING --> OUT: "Out of oven" (outAt = now, push + socket)
  BAKING --> CANCELLED: burnt / failed batch
  OUT --> SOLD_OUT: available = 0
  SOLD_OUT --> OUT: a hold expires or no-show returns stock
  OUT --> [*]: end of day (leftovers → Mystery Bag in P2)
  SOLD_OUT --> [*]
  CANCELLED --> [*]

  state PLANNED {
    [*] --> NotOpen
    NotOpen --> EarlyWindow: now ≥ earlyReserveFrom (Gold / pass)
    EarlyWindow --> PublicWindow: now ≥ publicReserveFrom
  }
```

## Timeline of one batch (example)

```mermaid
gantt
  title Butter croissant batch · scheduled out 15:30
  dateFormat HH:mm
  axisFormat %H:%M
  section Reservation windows
  Early reserve (Gold / pass)   :a1, 14:20, 10m
  Public reserve                :a2, 14:30, 60m
  section Kitchen
  Proofing & baking (BAKING)    :b1, 15:00, 30m
  Out of oven (OUT)             :milestone, m1, 15:30, 0m
  section Pickup
  Pickup grace window           :c1, 15:30, 30m
  No-show cut-off               :milestone, m2, 16:00, 0m
```
