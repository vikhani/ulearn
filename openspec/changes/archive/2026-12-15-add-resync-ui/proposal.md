# Proposal

## Why

The re-sync backend and the availability semantics it drives already exist (ADR-0004), but FLOW-8 is
not reachable from the UI: an owner cannot refresh a course after its source playlist changes, and
automated runs have no deterministic way to change a fixture playlist. Issue #62 closes both gaps.

## What Changes

- Add a **Re-sync** action to the course detail page: it disables and shows a spinner while the
  request is in flight, refetches the lesson list and progress on success, and surfaces failures as
  toasts — a `503` is retriable ("YouTube is busy, try again later") and a `404` reports the course is
  gone.
- Add a `useResyncCourse` mutation that `POST`s to `/api/courses/{id}/resync` and invalidates the
  course and progress queries.
- Make the `stub` profile's fixture playlists mutable and expose a stub-only test endpoint to add and
  remove a video, so e2e can exercise re-sync deterministically.
- Cover the mutation and the button states with unit tests.

## Capabilities

### Modified Capabilities

- `course-catalog`: the owner can re-sync a course from the course detail UI, and the `stub` profile
  exposes a deterministic re-sync test hook for automated runs.

## Impact

- Frontend: `frontend/src/features/courses/api.ts`, `CourseDetailPage.tsx`, `errors.ts`, and their
  tests.
- Backend: `StubYouTubeClient` gains mutable fixtures and a new `@Profile("stub")` test controller,
  with unit tests for both.
- Docs: `docs/api/catalog.md` documents the stub test endpoint.
- No production behavior changes outside the `stub` profile.
