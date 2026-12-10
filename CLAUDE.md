# CLAUDE.md

This repo's agent instructions live in `AGENTS.md` (shared by Antigravity, Claude Code and other tools). Import it:

@AGENTS.md

Claude Code specifics:
- Detailed rules are in `.agents/rules/*.md`. Read the ones relevant to the files you touch (each has a `globs` or `description` in its frontmatter).
- Procedures (next-step, verify-step, explain-mobile, db-change, add-test-case, write-adr) are in `.agents/skills/<name>/SKILL.md`. When the developer types one of those names, open that file and follow it.
