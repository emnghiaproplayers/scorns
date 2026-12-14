# CLAUDE.md

This repo's agent instructions live in `AGENTS.md` (shared by Antigravity, Claude Code and other tools). Import it:

@AGENTS.md

Claude Code specifics:
- Detailed rules are in `.agents/rules/*.md`. Read the ones relevant to the files you touch (each has a `globs` or `description` in its frontmatter).
- Procedures (next-step, verify-step, explain-mobile, db-change, add-test-case, write-adr) are in `.agents/skills/<name>/SKILL.md`. When the developer types one of those names, open that file and follow it.

## Developer constraints (always apply)

### Product
- Web and mobile must both have a visible **language switch** (Vietnamese ⇄ English). Plan step 1.6.
- Web and mobile must both have a visible **light / dark theme switch**. This makes the "optional" dark mode of `.agents/rules/ui-design-system.md` required: define its colours in `packages/ui-tokens` and check contrast in both themes.
- Every new screen must work in both languages and both themes.

### Security
- Never put keys, tokens, passwords, connection strings or confidential documents in code, docs, commits, logs or chat. Real values live only in `.env` (git-ignored) and the hosting dashboards; `.env.example` lists names with empty or harmless values.

### Way of working
- **Explain before any big change** (architecture, schema or migration, new dependency, deployment or CI, deleting things, edits across many files): what, why and what it affects. Then wait for approval.
- **Work in small steps**, one at a time.
- **Brief before moving on.** Before starting the next step, always say in one place what the earlier steps did and what the next step will do.
- **Commit as you go:** commit each finished piece of work as soon as it is done.
- **Diagram every finished feature, in draw.io.** When a feature is done, add or update a sequence diagram for it, plus any other diagram tied to the same use case (state, activity, ERD, use case). Every diagram is a `.drawio` file in `docs/diagrams/drawio/` with native, editable shapes (use case diagrams use UML actors and ellipses). Keep the Mermaid text in the matching `docs/diagrams/*.md` in step so it stays readable on GitHub, list new files in `docs/diagrams/README.md`, upload the `.drawio` files to the developer's Google Drive folder `scorns`, and link them in the report.
- At the end of each step, report in Vietnamese:
  1. what was just done and why;
  2. a short recap of the earlier steps;
  3. what the next step is and what you plan to do in it.
