# Proposal

## Why

In the course detail view the lesson title is hidden: the lesson row lays the title and every
trailing control on one line, and on the two-column layout the list column is narrow, so the
flexible `truncate` title collapses to its first character (shown as `1. 1...`) while the status
badge, mark actions, duration, and source link keep their full width. The shared public lesson list
uses the same single-line pattern and is prone to the same problem.

## What Changes

- Restructure the course detail lesson row into two lines: the position and the **full title** on the
  first line (the title wraps instead of collapsing), and the status badge, mark/clear actions,
  duration, and YouTube link grouped on a second line beneath the title.
- Apply the same two-line title-then-metadata structure to the shared public lesson list (title line,
  then duration and source link), so its titles are never crowded out either.
- Update the affected unit tests and verify the layout visually.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `course-catalog`: the course detail lesson list must keep each Lesson's title visible, with status,
  manual actions, duration, and source link placed beneath the title rather than beside it.
- `sharing`: the shared read-only lesson list must keep each Lesson's title visible, with duration and
  source link placed beneath the title.

## Impact

- Frontend: `frontend/src/features/courses/CourseDetailPage.tsx`,
  `frontend/src/features/sharing/PublicLessonList.tsx`, and their tests.
- No data, API, or backend changes.
