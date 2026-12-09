# Tasks

## 1. Change detection

- [x] 1.1 Add a `changes` job to `.github/workflows/ci.yml` using `dorny/paths-filter` that emits `backend`, `frontend`, `docker`, `openspec`, and `agent` booleans; verify the workflow parses and the job runs on a pull request.
- [x] 1.2 Gate the `backend`, `frontend`, `docker`, and `openspec` jobs with `if: needs.changes.outputs.<x> == 'true'`; verify a PR touching only `docs/agents/**` skips them (their checks report success) and a PR touching `backend/**` runs the full pipeline.

## 2. Agent config validation

- [x] 2.1 Add `scripts/validate-agent-config.sh` validating JSON/JSONC syntax, markdown frontmatter, referenced paths (with a documented local-only allowlist), and obvious secrets; verify it passes on the current tree and fails on a malformed sample.
- [x] 2.2 Add an `agent-config` job to `.github/workflows/ci.yml` gated on `agent == true`; verify it runs only for agent-only PRs and reports in under a minute.
- [x] 2.3 Wire the script into `scripts/lint.sh`; verify `make lint` runs it.

## 3. CodeQL filtering

- [x] 3.1 Add `paths-ignore` for the agent paths and markdown to the `pull_request` trigger of `.github/workflows/codeql.yml`; verify CodeQL is skipped for an agent-only PR and still runs for a code PR.

## 4. Documentation

- [x] 4.1 Document the classifier, the path globs, the `agent-config` job, and the skipped-jobs-report-success rule in `docs/development.md`.
- [x] 4.2 Update the merge gate in `docs/agents/workflow.md` to describe agent-only pull requests.

## 5. Verification

- [x] 5.1 Run `openspec validate --changes --strict`, `make lint`, and shellcheck; verify all pass.
- [ ] 5.2 Open the pull request and confirm on GitHub that an agent-only PR runs only `changes` and `agent-config`, and a backend PR runs the full pipeline.

## Workflow follow-up

- `AGENTS.md` references `@RALPH.md`, which is not tracked in the repository; the reference check allowlists it as a local-only/generated file. Track `RALPH.md` or drop the reference in a follow-up.
- The untracked local `opencode.json` holds a plaintext API key; rotate it and keep it out of version control.
