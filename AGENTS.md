# Code Quality Standards

Always apply these standards to all code you write.

For Ralph's Docker Sandboxes naming conventions (per-agent + per-project, used at startup and during cleanup), see @RALPH.md.

## Reuse Before Creating

Before writing new code, analyze existing utilities, components, hooks, helpers and tests:

1. **Search first** — grep/glob for similar functionality before implementing
2. **Extend if close** — if something exists that's 80% of what you need, extend it
3. **Extract if duplicating** — if you're about to copy-paste, extract to shared module instead

## File Size & Organization

Keep files between **200-300 lines max**. If a file exceeds this:

1. **Split by responsibility** — one module = one concern
2. **Extract sub-components** — UI pieces that can stand alone should
3. **Separate logic from presentation** — hooks/utils in their own files
4. **Group by feature** — co-locate related files, not by type

Signs a file needs splitting:
- Multiple unrelated exports
- Scrolling to find what you need
- "Utils" file becoming a junk drawer
- Component doing data fetching + transformation + rendering

## Task Execution

- **One task per invocation.** When working from `.agent/tasks.json`, complete exactly one task, commit, and stop. Never batch multiple tasks.
- **One task per branch, one PR per task.** Implement each task on its own branch cut from the current integration branch, and land it as its own pull request. Never mix multiple tasks in a single branch or PR.
- **Review before opening a PR.** Run the matching `code-reviewer-frontend` or `code-reviewer-java` subagent on the finished change and resolve its findings before pushing.
- **Delegate open-ended exploration.** For broad reconnaissance (surveying tasks, issues, build state, CI, specs, or how a subsystem works) or any investigation spanning many files, use the `explore` subagent instead of many direct read/grep/glob calls, to keep the main context lean. Reserve direct tools for reading a specific known file or a targeted symbol lookup.
- **Resolve the ticket before the code.** When asked to fix an issue or bug **without details** (no number, repro, or file), find the ticket first with `gh` — `gh issue list --search "<keywords>"`, then `gh issue view <n>` (see `docs/agents/issue-tracker.md`). Start from the tracker, not from local files.
- **Report blockers, don't improvise.** If the straightforward way you were asked to do something is unavailable (missing tool, permission, or command), stop and report the problem. Never silently substitute a different approach — for example, scanning local files when asked to read the issue tracker. This applies to subagents too: return the blocker instead of falling back.

## Code Style

1. Minimal comments. Write self-explanatory code and comment only the non-obvious *why*
2. Keep short block comments on methods and functions (purpose, params, return)
3. No workaround, hack, TODO, FIXME or "temporary" explanations in code comments. Fix it properly; if you can't, raise it via DECIDE/BLOCKED or log it in `.agent/logs/LOG.md`, never in the code
4. No comments that narrate changes or task history ("added for TASK-12", "changed from X")
5. Use Conventional Commit format

## Test To Verify Functionality

If you didn't test it, it doesn't work.

Verify written code by:
- Running unit tests
- Running end to end tests
- Checking for type errors
- Checking for lint errors
- Smoke testing and checking for runtime errors with Playwright
- Taking screenshots and verifying the UI is as expected
