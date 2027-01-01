# Diagrams index

The diagrams to read and edit are the draw.io files in [`drawio/`](drawio/) (same file names, one page per diagram; open them with [app.diagrams.net](https://app.diagrams.net) or the draw.io extension). The Markdown files below hold the same content as Mermaid text, so it can also be read on GitHub. Colours follow the Scorns vintage palette (see `docs/plan.md` §11).

To read them all on one page: `node scripts/diagrams-page.mjs <file.html>` draws each diagram and links its
draw.io version to the diagrams.net viewer.

| # | File | Type | Shows |
|---|---|---|---|
| 01 | [system-context](01-system-context.md) | Flowchart (C4 L1) | Users, Scorns, external services |
| 02 | [container-architecture](02-container-architecture.md) | Flowchart (C4 L2/L3) | Web, mobile, API modules, adapters, DB; request lifecycle |
| 03 | [monorepo-structure](03-monorepo-structure.md) | Dependency graph | Apps ↔ packages imports, folder tree |
| 04 | [deployment](04-deployment.md) | Deployment | Vercel, Render, Neon, GitHub Actions, EAS; environments |
| 05 | [erd](05-erd.md) | ER diagram | All MVP tables, keys, DB constraints |
| 06 | [use-cases](06-use-cases.md) | Use case | Customer side & back-office actors |
| 07 | [sequence-ovendrop-reserve-pay](07-sequence-ovendrop-reserve-pay.md) | Sequence | Reserve → pay → pickup / no-show / expiry |
| 08 | [sequence-payment-webhook](08-sequence-payment-webhook.md) | Activity + class | Webhook idempotency & edge cases; adapter contract |
| 09 | [sequence-ai-agent](09-sequence-ai-agent.md) | Sequence + flow | Tool calling, approval, handoff, fallback, guardrails |
| 10 | [sequence-auth-otp](10-sequence-auth-otp.md) | Sequence | Guest OTP, Google on Expo, cookies & realtime token |
| 11 | [state-order](11-state-order.md) | State machine | Order lifecycle + side effects |
| 12 | [state-bake-batch](12-state-bake-batch.md) | State + Gantt | Batch lifecycle, reservation windows timeline |
| 13 | [activity-costing](13-activity-costing.md) | Activity + class | Price change → margins; batch scaler; domain API |
| 14 | [loyalty-flow](14-loyalty-flow.md) | Activity | Earn, redeem, expire, reverse, reconcile; tiers |
| 15 | [screen-flow](15-screen-flow.md) | Sitemap | Web storefront, back office, mobile navigation |
| 16 | [code-sharing-web-mobile](16-code-sharing-web-mobile.md) | Flowchart + table | What's shared vs. per platform |
| 17 | [realtime-events](17-realtime-events.md) | Flow + sequence | Socket rooms, events, connection lifecycle |
| 18 | [cicd-pipeline](18-cicd-pipeline.md) | Flow + gitGraph | CI checks, deploys, branch naming |
| 19 | [roadmap-gantt](19-roadmap-gantt.md) | Gantt | 6-week plan |
| 20 | [test-pyramid](20-test-pyramid.md) | Pyramid + table | Test layers, cadence |
| 21 | [sequence-browse-menu](21-sequence-browse-menu.md) | Sequence | Product list: typed client → API → service → database |
| 22 | [sequence-sign-in](22-sequence-sign-in.md) | Sequence | Staff password and customer Google sign-in, role check |
| 23 | [sequence-phone-sign-in](23-sequence-phone-sign-in.md) | Sequence + state | Phone one-time code, send limit and lock |
| 24 | [activity-language-theme](24-activity-language-theme.md) | Activity | Switching language and light/dark theme |
| 25 | [sequence-profile-setup](25-sequence-profile-setup.md) | Sequence, decision | Welcome page after sign-up and editing the profile |
| 26 | [sequence-product-admin](26-sequence-product-admin.md) | Sequence, ERD | Admin manages products, signed photo upload, audit line on price change |
| 27 | [sequence-browse-menu-filter](27-sequence-browse-menu-filter.md) | Sequence, decision | Menu filters by category and allergen, product page |
| 28 | [sequence-bake-batches](28-sequence-bake-batches.md) | Sequence, state, decision | Plan and run a bake batch; free portions on the product page |
| 29 | [sequence-hold-expiry](29-sequence-hold-expiry.md) | Sequence | A hold runs out: lazy check + scheduled sweep give the portions back once |
| 30 | [sequence-counter-orders](30-sequence-counter-orders.md) | Sequence | Counter board: new paid order, steps, hand-over, print |
| 31 | [sequence-guest-checkout](31-sequence-guest-checkout.md) | Sequence, decision | Guest orders with a phone code in a dialog; finds the order again |
| 32 | [sequence-oven-board](32-sequence-oven-board.md) | Sequence, decision | Live oven board: stock changes reach every open page |
| 33 | [sequence-rich-description-gallery](33-sequence-rich-description-gallery.md) | Sequence | Markdown description with a live preview, and the photo gallery |
| 34 | [sequence-kitchen-fresh-badge](34-sequence-kitchen-fresh-badge.md) | Sequence | Kitchen screen buttons and the Just out badge on the customer board |
| 35 | [sequence-no-show-voucher](35-sequence-no-show-voucher.md) | Sequence, decision | Uncollected ready order becomes a no-show with a refund voucher; late payment rules |
| 36 | [sequence-delivery](36-sequence-delivery.md) | Sequence | Delivery: quote, order, assign a shipper, picked up, delivered |
| 37 | [activity-first-visit](37-activity-first-visit.md) | Activity | First visit: language, theme, opening, page transitions and loading |
| 38 | [sequence-customer-pages](38-sequence-customer-pages.md) | Sequence | Menu filter and paging; late batches leave the oven board |
| 39 | [sequence-voucher-checkout](39-sequence-voucher-checkout.md) | Sequence | Paying with a voucher: taken, released, remainder, fully covered order |
| 40 | [use-case-staff-area](40-use-case-staff-area.md) | Use case | Back office roles and their two frames |
| 41 | [sequence-pages-and-reorder](41-sequence-pages-and-reorder.md) | Sequence | Paged lists, My orders, one-tap reorder |
| 42 | [sequence-staff-and-settings](42-sequence-staff-and-settings.md) | Sequence | Staff account changes and store settings |
| 43 | [use-case-new-screens](43-use-case-new-screens.md) | Use case | My orders, Overview, Staff, Store settings |
| 44 | [sequence-ingredient-prices](44-sequence-ingredient-prices.md) | Sequence | Ingredient list and entering a new price |
| 45 | [sequence-recipes](45-sequence-recipes.md) | Sequence | Writing a recipe and what a baker is sent |
| 46 | [sequence-margin-report](46-sequence-margin-report.md) | Sequence | The menu-wide margin report and what-if |
| 47 | [sequence-batch-scaler](47-sequence-batch-scaler.md) | Sequence | Weighing table for any number of pieces, and printing it |
