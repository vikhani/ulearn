# Course Catalog Specification

## Purpose

Turn a user-supplied YouTube playlist URL into a structured Course: resolve the playlist and its videos through the YouTube Data API using a server-side key, store a shared Playlist snapshot, and keep it current through re-sync.

## Requirements

### Requirement: Add a playlist as a Course by URL

The system SHALL let an authenticated user add a Course by submitting a YouTube playlist URL, resolving the playlist and its videos through the YouTube Data API with a server-side key, and storing the playlist's ordered Lessons.

#### Scenario: FLOW-2 — add a playlist and view its Lessons
- **WHEN** a user submits a valid YouTube playlist URL
- **THEN** a Course owned by the user is created with the playlist's ordered Lessons, a non-playlist URL is rejected, and a playlist the user already added is refused

### Requirement: Re-sync course content

The system SHALL let the owner re-sync a Course so the source playlist's added and removed videos are reflected without losing existing progress.

#### Scenario: FLOW-8 — re-sync reflects playlist changes
- **WHEN** the owner re-syncs a Course whose playlist gained a Lesson and lost another
- **THEN** the new Lesson appears, the removed Lesson is retained as unavailable, and existing progress is preserved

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

### Requirement: Lessons list scrolls independently on wide layouts

On the wide two-column course detail layout, the Lessons list SHALL be bounded to the available
viewport height and scroll on its own, so every Lesson is reachable without scrolling the page past
the player. On narrow layouts it SHALL use the normal page scroll.

#### Scenario: Reaching the last Lesson on a wide layout
- **WHEN** the owner views a course with more Lessons than fit beside the player on a wide layout
- **THEN** the Lessons list scrolls independently and the last Lesson is reachable

#### Scenario: Narrow layout keeps page scroll
- **WHEN** the owner views the course on a narrow, single-column layout
- **THEN** the Lessons list uses the normal page scroll

### Requirement: Lesson rows keep the title visible

The course detail lesson list SHALL render each Lesson's title on its own line, unconstrained by the
lesson's controls, and SHALL place the status, manual actions, duration, and source link beneath the
title so they never crowd it out.

#### Scenario: Long title in the narrow list column
- **WHEN** the owner views a course whose lesson list renders in the narrow column of the two-column layout
- **THEN** each lesson's full title is shown (wrapping as needed) and the status badge, mark/clear actions, duration, and YouTube link appear below the title
