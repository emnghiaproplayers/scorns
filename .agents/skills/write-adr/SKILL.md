---
name: write-adr
description: Record an Architecture Decision Record in docs/adr when choosing or changing a significant technology, pattern or trade-off (e.g. new dependency, version upgrade, data model strategy).
---

# Write ADR

1. Find the next number in `docs/adr/` (4 digits).
2. Create `docs/adr/NNNN-<kebab-title>.md` from the template in `docs/adr/README.md`: Status, Date, Context, Decision, Consequences (+/−), Alternatives considered. Keep it under one page, in English.
3. If it replaces an older ADR, set the old one to `Superseded by NNNN`.
4. Add a row to the table in `docs/adr/README.md`.
5. If the decision changes the stack, update `AGENTS.md` §3 and `docs/plan.md` §4.
6. Summarise the decision for the developer in Vietnamese in 2–3 sentences.
