---
name: next-step
description: Start the next unchecked step of the Scorns roadmap in docs/plan.md §13. Use when the developer types /next-step or asks "làm bước tiếp theo".
---

# Next step

1. Open `docs/plan.md` §13 and find the **first** line matching `- [ ] **<n.n> ...**`. If the developer named a step number, use that one instead.
2. Re-read the related sections the step references (screens §7, data §8, rules §9, design §11, tests §12) and the relevant diagrams in `docs/diagrams/`.
3. Check the current repo state (what already exists, installed versions in `package.json`).
4. Reply **in Vietnamese** with:
   - **Bước:** number and title
   - **Mục tiêu:** 1–2 sentences
   - **Kế hoạch:** 3–8 bullet points (files to create or change, packages to add with the reason, migrations)
   - **Cách kiểm tra:** copied from the step's "Kiểm tra", plus the tests you will add
   - **Rủi ro / câu hỏi:** anything that needs a decision
5. **Stop and wait for approval.** Do not write code yet.
6. After approval: create branch `feature/step-<phase>-<n>-<slug>`, implement in small commits (don't push), add tests, update i18n (vi + en), `.env.example`, and docs/diagrams if data or flows changed.
7. Finish by running the `verify-step` skill.
