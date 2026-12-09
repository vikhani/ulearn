# Spec Delta

## ADDED Requirements

### Requirement: Re-sync a course from the course detail UI

The course detail view SHALL offer a Re-sync action that refreshes the course against its source
playlist, showing progress while the request is in flight and reflecting the refreshed lessons and
progress when it succeeds.

#### Scenario: Re-sync shows progress and refreshes the course
- **WHEN** the owner activates Re-sync on a course detail page
- **THEN** the action is disabled and shows a spinner until the request settles, and on success the
  lesson list and progress are refetched so added lessons appear and removed lessons show as
  unavailable

#### Scenario: Re-sync failure is reported
- **WHEN** a Re-sync request fails because YouTube is temporarily unavailable (`503`)
- **THEN** the UI shows a retriable toast reading "YouTube is busy, try again later"

#### Scenario: Re-sync of a missing course is reported
- **WHEN** a Re-sync request fails because the course no longer exists (`404`)
- **THEN** the UI shows a toast explaining the course is no longer available

### Requirement: Stub profile exposes a deterministic re-sync test hook

The `stub` profile SHALL expose a test-only endpoint, active only under that profile, that adds or
removes a video in a fixture playlist so automated runs can exercise re-sync deterministically.

#### Scenario: Add and remove a fixture video
- **WHEN** an automated run adds a video to a fixture playlist through the stub test endpoint and
  re-syncs the course
- **THEN** the added video appears as a lesson, and removing a video and re-syncing marks that lesson
  unavailable

#### Scenario: Test hook is scoped to the stub profile
- **WHEN** the application runs without the `stub` profile
- **THEN** the test endpoint is not registered and is unreachable
