# Proposal

## Why

Learners lose their place in a Course: the embedded player always starts each Lesson at 0, and the lesson list shows only a Complete/In-progress badge, so a learner cannot see how far they watched or pick up where they stopped. ulearn already records playback progress server-side but discards the position, so the value that would enable resuming is thrown away.

## What Changes

- Track each Lesson's last playback position per user, separately from the maximum watched time that drives completion.
- Resume a Lesson's video at the user's last position when they open it, restarting from the beginning when that point is within the completion threshold of the end (or the Lesson is already complete).
- Show each Lesson's watched progress as a percentage and bar alongside its title and status in the Course lesson list.
- No breaking change to the existing heartbeat and manual-mark request contracts; the lesson progress view gains a derived resume field.

## Capabilities

### New Capabilities

<!-- None: this extends behavior already owned by progress-tracking. -->

### Modified Capabilities

- `progress-tracking`: add per-Lesson playback-position tracking and resume, and surface per-Lesson watched progress in the Course lesson list.

## Impact

- **Backend**: new `last_position_seconds` column on `lesson_progress` (migration), entity update on heartbeat, and a resolved `resumePositionSeconds` in the lesson progress view.
- **Frontend**: the YouTube IFrame wrapper accepts a start position; the lesson player starts at the saved position; the Course lesson list renders per-lesson progress; the lesson row is extracted from `CourseDetailPage`.
- **API**: `GET /api/courses/{id}/progress` and the heartbeat/mark responses gain a resume field. Existing request bodies are unchanged.
- **Tests/docs**: backend persistence and integration tests, frontend unit tests, a Playwright resume spec, and the `docs/testing.md` spec-to-test mapping.
- **Constraint**: completion, manual marks, and owner scoping are unchanged. Resume covers only playback inside ulearn's embedded player (ADR-0001).
