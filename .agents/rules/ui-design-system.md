---
trigger: model_decision
description: Scorns vintage yellow-brown design system. Use whenever creating or styling UI on web or mobile.
---

# Scorns vintage design system

Mood: old French bakery, kraft paper, letterpress labels, butter yellow, oak brown. Warm, calm, handmade. Not neon, not grey.

## Colour tokens (single source: `packages/ui-tokens`)
| Token | Hex | Use |
|---|---|---|
| espresso | #3B2A1E | primary text, headings |
| mocha | #5A4636 | secondary text |
| cocoa | #6B4226 | primary buttons (text `cream`), active states |
| crust | #8C5A35 | links, focus ring, accents |
| caramel | #B7793A | decoration, icons, large text ≥ 24px only (3.1:1 on cream) |
| mustard | #D4A24C | "fresh out of the oven" badges (text `espresso`) |
| butter | #EBCB8B | soft highlights, selected rows |
| latte | #D9C6A5 | borders, dividers, skeletons |
| cream | #F6EEDC | page background |
| parchment | #FBF7EE | cards, inputs |
| sage | #5E6E45 | success, in stock |
| brick | #9E3B2A | error, sold out, low-margin alert |
| dusty | #46667A | info, neutral status |

Dark mode (required, web and app): the colour of each role per theme is in `packages/ui-tokens/src/semantic.json`
(background #211812, text cream, primary button mustard with espresso text). Components use role classes
(`text-muted-foreground`, `text-destructive`, `bg-card`), not raw palette names, so both themes follow.

## Typography
- Headings: Playfair Display (with the Vietnamese subset). Body: Be Vietnam Pro. Numbers: `tabular-nums` for prices and countdowns.
- Scale: 14 / 16 (body) / 20 / 24 / 32 / 44.

## Components
- Radius 6–8px. 1px `latte` borders. Shadows warm brown and very soft (`0 1px 2px rgb(59 42 30 / 0.08)`).
- Product card = vintage label: dashed inner border and a round "stamp" showing the batch time in `mustard`.
- Optional subtle paper texture (SVG noise ≤ 4% opacity). Disable it with `prefers-reduced-motion` / `prefers-reduced-data`.
- Motion: gentle (150–250 ms, ease-out); a "puff" scale on fresh batches; no bouncing.
- Kit: `apps/web/src/components/ui` (shadcn/ui base, restyled; effects adapted from Joly UI with its MIT notice). Use these components instead of styling raw elements again.
- Library: `motion` (`motion/react`). CSS animations for anything that must work before scripts load. Everything stops under `prefers-reduced-motion`.
- Default language: English; Vietnamese through the switch.
- Icons: Lucide, stroke 1.5, colour cocoa.
- Countdown and stock: big tabular numbers. Sold out = brick text plus a strikethrough price; low stock (≤ 3) = mustard badge.
- Accessibility: body text contrast ≥ 4.5:1 (all token pairs above are pre-checked); focus ring 2px crust; touch targets ≥ 44px.
