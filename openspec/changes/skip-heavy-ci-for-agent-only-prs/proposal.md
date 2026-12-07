# Proposal

## Why

When a pull request touches **only agent/tooling files** (`.agent/**`, `.opencode/**`, `.claude/**`, `docs/agents/**`, `AGENTS.md`), the full `CI` pipeline — backend build plus ~11-minute PIT, frontend lint/test/build, docker — and `CodeQL` run for no benefit. A docs-only agent change (like #42) spends the same CI budget as a source change, and nothing validates the agent config files themselves (issue #43).

## What Changes

- Add a lightweight `changes` job to `.github/workflows/ci.yml` that classifies the changed paths and gates the heavy `backend`, `frontend`, `docker`, and `openspec` jobs so each runs only when its paths change.
- Add an `agent-config` job that validates agent/tooling files — JSON/JSONC syntax, markdown frontmatter, referenced paths, and obvious secrets — when agent paths change.
- Skip `CodeQL` on agent-only pull requests via `paths-ignore`.
- Document the classifier, the path globs, and the validation in `docs/development.md` and `docs/agents/workflow.md`.

## Capabilities

### New Capabilities

- `build-and-delivery`: CI filters the heavy jobs by changed paths and adds a focused, fast agent-config validation job, while preserving required status-check semantics. (The capability is introduced by the in-flight `add-youtube-study-service` change; this change adds requirements to it.)

## Impact

- `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`
- `scripts/validate-agent-config.sh` (new), `scripts/lint.sh`
- `docs/development.md`, `docs/agents/workflow.md`
- No application code or runtime behavior changes.
