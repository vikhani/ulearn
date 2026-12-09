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
