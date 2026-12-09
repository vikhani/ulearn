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
