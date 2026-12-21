# 33 · Sequence: rich product description and photo gallery

Use cases "Describe a product" (admin, `/admin/products`) and "Look at a product" (customer,
`/menu/[slug]`). The description is stored as plain text that may contain a little Markdown: bullets,
numbered lists, **bold** and *italics*. The admin edits it with buttons and a live preview; the shop
shows it through `react-markdown`, which only lets those few elements through, so nothing typed into
the text can add HTML, links or pictures. Search engines and share cards get the words without markup
(`plainText`). The product page shows every photo as a gallery.

```mermaid
sequenceDiagram
  autonumber
  actor A as Admin
  participant F as Admin form (browser)
  participant API as API (Hono)
  participant D as PostgreSQL
  actor C as Customer
  participant W as Web (Next.js)

  A->>F: Select words, press B, I, bullets or AA
  F->>F: Edit the text locally (domain/markdown helpers)
  F-->>A: Live preview through the same renderer as the shop
  A->>F: Upload extra photos (up to 8)
  F->>API: PATCH /api/admin/products/:id (description, imageUrls)
  API->>API: Validate with Zod (length, https images)
  API->>D: Save description and photo list
  API-->>F: Saved

  C->>W: Open /menu/almond-croissant
  W->>API: GET /products/:slug
  API-->>W: description (Markdown text) and photo addresses
  W->>W: Render only p, strong, em, ul, ol, li, br
  W->>W: plainText(description) for title tags, share cards, structured data
  W-->>C: Description with bullets and a gallery
  C->>W: Press a thumbnail or the big photo
  W-->>C: Photo changes, or full-screen view with arrows, keys, swipe (no reload)
```

## Notes

- No database change: `description` and the photo list already existed.
- "Capitals" (AA) changes the letters themselves; Markdown has no such style.
- Photos are served resized and converted by Cloudinary (`f_auto,q_auto`).
