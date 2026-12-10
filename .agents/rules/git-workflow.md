---
trigger: model_decision
description: Git branching, commit messages and PR conventions. Use when preparing commits, branches or pull requests.
---

# Git workflow

- One branch per plan step: `feature/step-<phase>-<n>-<slug>` (e.g. `feature/step-2-4-order-hold`).
- Conventional Commits in English: `feat(orders): hold stock atomically`, `test(loyalty): ...`, `docs(plan): tick step 2.4`, `chore`, `fix`, `refactor`.
- Small commits. Each should build and pass tests.
- PR description: the step number and title from plan §13, what changed, how it was verified (the step's "Kiểm tra"), screenshots/GIFs for UI, and new env vars.
- Never commit `.env`, keys, or generated secrets. Never force-push `main`.
- Only commit or push when the developer explicitly asks.
