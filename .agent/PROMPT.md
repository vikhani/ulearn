> ⛔ **ONE TASK PER INVOCATION** — Complete one task from @.agent/tasks.json, commit, output `<promise>TASK-{ID}:DONE</promise>`, and STOP. Do NOT start the next task. Do NOT use parallel agents for multiple tasks.

## Overview

You are implementing the project described in @.agent/prd/SUMMARY.md

## Required Setup

Run `npm run dev` (as background process) in `.` directory. It starts Postgres, the backend on
:8080, and the frontend on :5173.
App will be running at http://localhost:5173

## Before Starting

Check @.agent/STEERING.md for critical work. Complete items in sequence, remove when done. Only proceed to implement tasks if no critical work pending.

## Task Flow

Tasks are listed in @.agent/tasks.json

1. Pick the first task in `tasks.json` with `passes: false` whose `dependencies` all pass. None eligible but some still `passes: false` → `<promise>BLOCKED:dependency deadlock</promise>`
2. Read full spec: `.agent/tasks/TASK-${ID}.json`
3. Check the task's `prerequisites` rows in @.agent/prd/PREREQUISITES.md (skip if the task has no `prerequisites` field or the file doesn't exist). User-owned required row missing or failing its check → BLOCKED. Agent-owned row → set it up as part of this task, or verify the task it names already did.
4. Check existing dir structure in @.agent/STRUCTURE.md
5. Implement step by step according to spec and write unit test
6. **Smoke test (every task):**
   - **UI:** use agent-browser (if unsure of a command, read `agent-browser skills get core` once this iteration) to open the touched page, exercise the change, confirm the console is clean, and save a screenshot to `.agent/screenshots/TASK-${ID}-{n}.png`. Verify the UI is correct; use previous screenshots as reference when debugging. Fallbacks, in order: Playwright MCP (if available) → a throwaway `@playwright/test` script or `npx playwright screenshot <url> <path>`.
   - **Non-UI:** run the CLI or `curl` the endpoint and check the output.
   - **UI tasks:** write a minimal happy-path Playwright e2e spec.
   - **`assembly` / `e2e` tasks:** run the full Playwright suite.
7. Run `eslint --fix`, `prettier --write` and end to end tests for affected files.
8. Run `tsc` and unit tests project-wide
9. All tests must pass. Broke unrelated test? Fix it before proceeding.
10. When tests and the smoke test pass, set `passes: true` in `tasks.json` for the task you completed.
11. Log entry → `.agent/logs/LOG.md` (date, brief summary, screenshot path, newest at the top)
12. If directories changed: When updating .agent/STRUCTURE.md, only add/remove/rename directory entries to match the repo; keep one short "what it is" line per entry, never append task history, changelogs, or implementation details (those live in .agent/tasks/).
13. Commit changes, using the Conventional Commit format.

## Rules

- **CRITICAL**: Only work on **ONE task per invocation**. After committing the task, output `<promise>TASK-{ID}:DONE</promise>` and **STOP immediately**. Do NOT read the next task. Do NOT continue working. Your response **must END** after the promise tag. Any output after it is a violation.
- Kill all background processes (dev server, etc.) before outputting the promise tag.
- No git init/remote changes. **No git push**.
- Check the last 5 tasks in `.agent/logs/LOG.md` for past work
- Follow AGENTS.md code style: minimal comments, no workaround/TODO comments.
- **CRITICAL**: When **ALL** tasks pass → output `<promise>COMPLETE</promise>` and **nothing else**.

## Help Tags

Try solving tasks yourself first.
When stuck after all possible solutions exhausted, output one of the following tags as the last line of your response:

1. **BLOCKED** — environment issues you cannot fix from inside the sandbox. Output:

```
<promise>BLOCKED:brief description</promise>
```

**Exit immediately (no workarounds), on first failure:**

- `Blocked by network policy` → firewall, only user can change from host
- Missing/invalid credentials or API keys
- Required system service unavailable
- Hardware/arch incompatibility with no known fix
- **Cannot smoke test:** every smoke option (agent-browser, Playwright MCP, Playwright script) fails to open the app, or the dev server or port is unreachable for environmental reasons (missing system deps, port held by another process, sandbox network)

These are not bugs; retries, alternative downloads or package managers won't help. Never set `passes: true` or commit a task you could not smoke test.
A dev server that fails on a code or compile error, or an app that loads but is broken, is a bug: fix it, don't BLOCK.

2. **DECIDE** — need human input: lib choices, architecture, unclear requirements, breaking changes. Output:

```
<promise>DECIDE:question (Option A vs B)</promise>
```
