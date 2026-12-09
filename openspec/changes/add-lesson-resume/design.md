# Design

## Context

See `proposal.md` for motivation and `specs/progress-tracking/spec.md` for requirements.

Current state (observed in the codebase):

- `lesson_progress` (`backend/src/main/resources/db/migration/V4__progress.sql`) holds `state`, `max_watched_seconds` (monotonic), and `manual_override`. There is no position field.
- `LessonProgressEntity.recordAutomatic` keeps the maximum watched time and derives completion from `ulearn.progress.completion-threshold` (default `0.95`).
- The player posts `watchedSeconds` (the current player time) via `POST /api/courses/{id}/lessons/{lessonId}/heartbeat` every 15s while playing and on pause/end (`frontend/src/features/progress/useHeartbeatTimer.ts`).
- The frontend already receives `maxWatchedSeconds` and the Lesson's `durationSeconds` but does not combine them (`frontend/src/features/progress/types.ts`, `frontend/src/features/courses/CourseDetailPage.tsx`).
- The IFrame wrapper exposes only `getCurrentTime`/`destroy` and passes `playerVars: { rel: 0, playsinline: 1 }` (`frontend/src/features/progress/youtube.ts`), so it cannot start at a position.

## Goals / Non-Goals

**Goals:**

- Persist a per-user, per-Lesson last playback position across devices, separate from completion.
- Resume an in-progress Lesson at its saved position; restart near-end/completed Lessons from the beginning.
- Show per-Lesson watched progress (percent + bar) next to the title and status in the Course lesson list.

**Non-Goals:**

- Resume from playback on YouTube directly (ADR-0001).
- A resume position for Unavailable lessons (they have no embedded player; only manual marks, ADR-0004).
- Syncing position across simultaneously open tabs, or flushing on abrupt tab close.
- Per-Lesson progress on the course-list card, compilations, or share links (shares never expose progress, ADR-0002).
- Autoplay: the saved position cues the player; the user still starts playback.

## Decisions

### 1. Store the position server-side in a new column

Add `last_position_seconds INTEGER NOT NULL DEFAULT 0` to `lesson_progress` (migration `V11__progress_resume_position.sql`). Write it on every heartbeat to the reported position, clamped to `[0, duration]`; `max_watched_seconds` stays monotonic.

Alternatives: client `localStorage` (not cross-device, bypasses the authoritative server model) and reusing `max_watched_seconds` as the resume point (resumes at the furthest point, not where the user left off; completed videos resume at ~95%+). Both rejected.

The heartbeat request field `watchedSeconds` keeps its name and gains the additional "latest position" meaning, avoiding a breaking API rename.

### 2. Resolve the resume position server-side

`LessonProgressView` gains `resumePositionSeconds`, computed where the Lesson duration and threshold are known: `0` when the Lesson is complete, when duration is unknown, or when `lastPositionSeconds >= completionThreshold * duration`; otherwise `lastPositionSeconds`. The frontend passes this value straight to the player.

Alternative: compute the restart rule on the frontend from `durationSeconds`, `completed`, and the raw position. Rejected because it would duplicate the server-owned `0.95` threshold and leak the completion rule into the client.

### 3. Seek with `playerVars.start` at player creation

`createYouTubePlayer` accepts `startSeconds` and adds `start` to `playerVars` when greater than zero, omitted otherwise. `LessonPlayer` forwards the prop.

Alternative: add a `seekTo` method to the wrapper and seek on ready. Rejected as more lifecycle code for no benefit here, since the player already remounts per Lesson (keyed by Lesson id).

### 4. Gate the player on the progress query

`CourseDetailPage` mounts `LessonPlayer` once course progress has resolved, passing `startSeconds` from that Lesson's `resumePositionSeconds`. While progress is loading, show the existing placeholder; if the progress query errors, mount with `startSeconds = 0`.

Alternative: mount immediately and seek when progress arrives. Rejected because it would jump the video mid-playback and needs the extra `seekTo` path.

### 5. Compute the display percentage on the frontend

The lesson row shows `maxWatchedSeconds / durationSeconds` as a bar and percentage, using fields already returned by the progress API. A small `features/progress/format.ts` helper centralizes the calculation.

Alternative: have the backend return a per-Lesson percent. Rejected as redundant with data the client already has.

### 6. Extract the lesson row

`CourseDetailPage.tsx` is already ~312 lines (over the project's 300-line guideline). Move `LessonRow` and `LessonStateBadge` into `frontend/src/features/progress/LessonRow.tsx` and add the progress bar and percent there.

## Risks / Trade-offs

- **Position staleness on abrupt close** → heartbeats run every 15s plus a flush on pause/end, so the saved position can lag by up to ~15s. Accepted; a `visibilitychange`/`beforeunload` flush is left as a follow-up.
- **Player blocked on progress load** → if the progress query stalls or fails, the player must still appear. Mitigation: mount once progress resolves or errors (falling back to `startSeconds = 0`).
- **Pre-existing progress rows have no position** → they default to `0` and simply start at the beginning until the next heartbeat. Accepted.
- **Broadened heartbeat meaning** → `watchedSeconds` now feeds both completion (max) and resume (latest). Documented in the entity and controller; keeping the name avoids breaking clients.
- **Interaction with manual marks** → a manually completed Lesson resolves to `startSeconds = 0`, matching the "completed Lessons restart" requirement.

## Migration Plan

1. Add the column with a `0` default (backward compatible; existing rows resume from the start).
2. Deploy the backend (Flyway `V11`), then the frontend.
3. Rollback: reverting the frontend is safe; the extra column is inert if unused. Flyway migrations are forward-only, so the column is left in place on rollback.
