---
name: add-test-case
description: Add or update a row in docs/testing/test-cases.csv (mirrored to the "Scorns – Test Cases & Load Results" sheet). Use whenever a new user flow, business rule or load scenario is implemented or tested.
---

# Add test case

1. Open `docs/testing/test-cases.csv`. Columns (keep this order, comma-separated, quote fields containing commas):
   `ID,Title,Layer,Priority,Status,Plan Step,Module,Tool,Expected Result,Steps,Preconditions,Automated,Last Run,Notes`
2. ID format: `TC-<MODULE>-<NNN>` (modules: AUTH, MENU, OVEN, ORD, PAY, DEL, COST, LOY, AI, REHEAT, ADMIN, MOB, SEC) or `LT-0N` for load tests.
3. Layer ∈ `Unit | API | E2E-Web | E2E-App | Load | Eval | Manual`. Priority ∈ `P0 | P1 | P2`. Status ∈ `Not run | Pass | Fail | Blocked`.
4. Write Title, Steps and Expected Result in English, short and verifiable. Put the test file path in Notes once it is automated.
5. After running tests, update Status and Last Run (YYYY-MM-DD). For load tests, put key numbers (p95, error %, oversells) in Notes.
6. Tell the developer (in Vietnamese) which rows changed, so they can paste them into the shared sheet.
