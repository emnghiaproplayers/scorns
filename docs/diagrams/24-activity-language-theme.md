# 24 · Language and theme (step 1.6)

Every page carries two switches. The language is in the address (`/vi`, `/en`); the back office has no
language there, so it follows a cookie. The theme is remembered in the browser; its colours per role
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
  B --> C{Language in the address?}
  C -- yes --> D[Open the same page under the other language]
  C -- no, back office --> E[Refresh, the server reads the cookie]
  D --> F[All text in the other language]
  E --> F
```
