# Build and Delivery Specification

## Purpose

Keep the whole service in one repository with scripted, Docker-based setup and free GitHub Actions CI that builds and tests every change.

## Requirements

### Requirement: Single repository with scripted, containerized build

The project SHALL be contained in one repository and SHALL provide idempotent setup and build scripts and Docker definitions that run the full stack from environment configuration, with no secrets committed or baked into images.

#### Scenario: One-command local stack
- **WHEN** a developer runs the documented setup, build, and Docker Compose commands
- **THEN** the backend, frontend, and database build and start from the single clone using environment variables

### Requirement: Path-filtered CI with agent-config validation

The CI pipeline SHALL run each heavy job (backend, frontend, docker, openspec) only when its paths change, SHALL report success for skipped jobs so required checks stay satisfied, and SHALL run a focused validation job for agent/tooling-only pull requests instead of the heavy jobs.

#### Scenario: Agent-only pull request skips the heavy jobs
- **WHEN** a pull request changes only agent/tooling paths
- **THEN** the backend, frontend, docker, and openspec jobs report success without running, CodeQL is skipped, and the agent-config job validates the agent configuration

### Requirement: Playwright end-to-end CI job

The CI pipeline SHALL run the Playwright end-to-end suite in a dedicated `e2e` job gated by the `changes` classifier, so the job runs only when a path the suite depends on changes.

#### Scenario: Relevant change runs the e2e job
- **WHEN** a pull request changes a path the e2e suite depends on (`backend/**`, `frontend/**`, `tests/**`, the Playwright config, the root package files, or the workflow)
- **THEN** the `e2e` job runs the Playwright suite

#### Scenario: Unrelated change skips the e2e job
- **WHEN** a pull request changes only paths the e2e suite does not depend on
- **THEN** the `e2e` job is skipped and reports a successful status

### Requirement: e2e job runtime

The `e2e` job SHALL start a Postgres service, boot the backend on the `stub` profile with a dummy `YOUTUBE_API_KEY` and the bootstrap owner credentials, build and serve the frontend, and install the Chromium browser before running the suite.

#### Scenario: Stubbed stack serves the suite
- **WHEN** the `e2e` job runs
- **THEN** Postgres is available, the backend is up on the stub profile, the frontend build is served, and Chromium is installed

### Requirement: e2e job free and secretless

The `e2e` job SHALL use only free GitHub-hosted runners and service containers and SHALL NOT require any repository secret. A failing Playwright spec SHALL fail the job.

#### Scenario: A failing spec fails the job
- **WHEN** a Playwright spec fails
- **THEN** the `e2e` job fails

#### Scenario: No repository secret required
- **WHEN** the `e2e` job runs
- **THEN** it uses a dummy `YOUTUBE_API_KEY` and the inlined bootstrap test credentials, with no repository secrets
