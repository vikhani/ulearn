# Spec Delta

## ADDED Requirements

### Requirement: Path-filtered CI jobs

The CI pipeline SHALL classify the changed paths of a pull request and run each heavy job (`backend`, `frontend`, `docker`, `openspec`) only when its paths change. A job skipped for this reason MUST report a successful status so that required checks are preserved and no check is left pending.

#### Scenario: Heavy jobs are skipped for unrelated changes
- **WHEN** a pull request changes only paths that no heavy job depends on
- **THEN** the `backend`, `frontend`, `docker`, and `openspec` jobs are skipped and their checks report success

#### Scenario: Source PR runs the full pipeline
- **WHEN** a pull request changes any path under `backend/**` or `frontend/**`
- **THEN** the corresponding heavy jobs run as before

#### Scenario: Skipped heavy jobs do not block merges
- **WHEN** a required heavy job is skipped because its paths did not change
- **THEN** its check reports success and the pull request is not blocked by a pending check

### Requirement: Agent-only change detection

The CI pipeline SHALL treat a pull request as agent-only when every changed file matches the agent/tooling paths (`.agent/**`, `.opencode/**`, `.claude/**`, `docs/agents/**`, and the root agent files `AGENTS.md`, `CLAUDE.md`, `RALPH.md`, `ralph.sh`, `opencode.json`, `.mcp.json`), and SHALL run a focused validation job for such changes instead of the heavy build and test jobs. CodeQL analysis SHALL be skipped for agent-only pull requests.

#### Scenario: Agent-only PR skips the heavy pipeline
- **WHEN** a pull request changes only agent/tooling paths
- **THEN** the `backend`, `frontend`, `docker`, and `openspec` jobs are skipped, CodeQL does not run, and the agent-config job runs

### Requirement: Agent configuration validation

The project SHALL validate the agent/tooling configuration on changes to agent paths. The validation SHALL parse the JSON and JSONC configuration files, parse the YAML frontmatter of agent, command, and skill markdown files, verify that file references from `AGENTS.md` and `docs/agents/*.md` resolve (allowing a documented list of local-only/generated files), and fail on obvious credentials in changed agent files.

#### Scenario: Valid configuration passes
- **WHEN** the agent configuration is well-formed
- **THEN** the agent-config job passes

#### Scenario: Malformed configuration fails
- **WHEN** a changed agent file has invalid JSON/JSONC, invalid frontmatter, a broken file reference, or an obvious credential
- **THEN** the agent-config job fails and the failure is visible on the pull request
