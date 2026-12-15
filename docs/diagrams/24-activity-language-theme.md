# 24 · Language and theme (step 1.6)

Every page carries two switches. No address carries the language: it is kept in a cookie, so switching never changes the URL or reloads
the page. The theme is remembered in the browser; its colours per role
are in `packages/ui-tokens/src/semantic.json`.

## Theme

```mermaid
flowchart TD
  A[Page is parsed] --> B{Choice saved?}
  B -- yes --> C[Use it]
  B -- no --> D[Use what the device prefers]
  C --> E[Set data-theme before the first paint]
  D --> E
  E --> F{Theme button pressed?}
  F -- yes --> G[Swap light and dark, save it] --> E
```

## Language

```mermaid
flowchart TD
  A[Language button pressed] --> B[Save the language in a cookie]
  B --> C[Swap the text in the browser at once]
  B --> D[Soft refresh in the background]
  D --> E[Server-drawn text follows]
  C --> F[Same address, same page, nothing lost]
  E --> F
```
