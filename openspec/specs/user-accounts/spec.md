# User Accounts Specification

## Purpose

Scope all study data to an identified owner. The first version authenticates a single bootstrap user with HTTP Basic (ADR-0008); the multi-user account model (registration, login, sessions, profile) is the target a follow-up change will implement.

## Requirements

### Requirement: Authenticated, owner-scoped access

The system SHALL authenticate the user and SHALL scope every Course, Goal, Study Plan, Compilation, and share link to its authenticated owner, denying access to resources owned by another user.

#### Scenario: Owner access is scoped to the authenticated user
- **WHEN** an authenticated user requests a resource they own
- **THEN** the system returns it, and a request for a resource owned by another user is denied without revealing its contents
