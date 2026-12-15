# ADR-0011: Seed the bootstrap credential once

- **Status**: Accepted
- **Date**: 2026-12-09

## Context

The interim single-user auth (ADR-0008) seeded the bootstrap account on every startup and refreshed
its BCrypt password hash from `BOOTSTRAP_PASSWORD`. That made the environment password the source of
truth, so any password a user changed through the API would be overwritten on the next restart.

## Decision

Create the bootstrap user row and its credential only when they do not already exist. An existing
credential is never re-encoded or replaced at startup. The configured `BOOTSTRAP_PASSWORD` is the
initial password for a fresh account, not a value that is re-asserted on boot.

## Consequences

- A password changed through the account API survives restarts.
- Rotating `BOOTSTRAP_PASSWORD` no longer changes an existing account; the initial password applies
  only when the credential is first created.
- This keeps the interim model compatible with the deferred multi-user swap (ADR-0008), where the
  environment password is not a runtime source of truth.
