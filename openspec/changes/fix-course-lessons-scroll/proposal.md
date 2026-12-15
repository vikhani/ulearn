# Proposal

## Why

On the course detail view's wide (two-column) layout, the Lessons list grows with the page instead
of owning its scroll, so when the list is taller than the viewport the last Lesson sits below the
fold and can only be reached by scrolling the whole page past the large embedded video player — which
an embedded iframe also captures scroll from. Owners cannot reliably reach the bottom of the study
list.

## What Changes

- Bound the course detail Lessons list to the available viewport height on the wide layout and let it
  scroll on its own, so every Lesson is reachable without scrolling the page past the player.
- Leave the narrow (single-column) layout on the normal page scroll.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `course-catalog`: on the wide course detail layout the Lessons list scrolls independently and the
  last Lesson is reachable; the narrow layout keeps the normal page scroll.

## Impact

- Frontend: `frontend/src/features/courses/CourseDetailPage.tsx` and its test.
- No data, API, or backend changes.
