---
name: verify-step
description: Verify the current roadmap step is truly done (Definition of Done), tick it in docs/plan.md and explain it to the developer. Use when the developer types /verify-step or after finishing a step.
---

# Verify step

1. Run `pnpm lint && pnpm typecheck && pnpm test` (plus `pnpm test:e2e` or `pnpm agent:eval` if the step touches those areas). Paste a short summary of the results.
2. Execute every item of the step's **"Kiểm tra"** in `docs/plan.md` §13. For anything manual (UI, phone, SePay dashboard), give the developer exact click-by-click instructions in Vietnamese and ask them to confirm.
3. Check Definition of Done (plan §14):
   - [ ] tests added for new logic
   - [ ] new user flows added to `docs/testing/test-cases.csv`
   - [ ] no hard-coded UI strings; vi + en keys exist (`pnpm i18n:check`)
   - [ ] `.env.example` updated; no secrets committed
   - [ ] diagrams / ERD / plan §8 updated if data or flows changed
4. If everything passes, change the step's `- [ ]` to `- [x]` in `docs/plan.md`.
5. Propose (don't run unless asked) a Conventional Commit message and PR description.
6. **🎓 Giải thích** in Vietnamese, 3–6 sentences: what was built, why this approach, one concept to remember. For mobile work, include the web comparison.
7. Name the next step so the developer knows what's coming.
