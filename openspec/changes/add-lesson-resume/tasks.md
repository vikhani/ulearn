# Tasks

## 1. Backend: playback-position persistence

- [x] 1.1 Add `backend/src/main/resources/db/migration/V11__progress_resume_position.sql` adding `last_position_seconds INTEGER NOT NULL DEFAULT 0` to `lesson_progress`; verify it applies by running `cd backend && ./gradlew --no-daemon test` (Testcontainers starts Postgres).
- [x] 1.2 Add a `lastPositionSeconds` field to `LessonProgressEntity`, initialize it to `0`, and update it (clamped to `[0, duration]`) inside `recordAutomatic` while leaving `maxWatchedSeconds` monotonic; add cases to `LessonProgressPersistenceTest` for latest-position recording, clamping, and preserved max; verify with `cd backend && ./gradlew --no-daemon test`.

## 2. Backend: resume resolution in the API

- [x] 2.1 Add `resumePositionSeconds` to `LessonProgressView` and compute it in `ProgressService` (heartbeat, mark, clear, and `getCourseProgress`) as `0` when the Lesson is complete, the duration is unknown, or `lastPositionSeconds >= completionThreshold * duration`; otherwise return the position; verify via the integration tests added in 2.2.
- [x] 2.2 Add `ProgressTrackingIntegrationTest` cases: a heartbeat records the position; an in-progress Lesson returns that position as `resumePositionSeconds`; a position at/after the threshold returns `0`; a completed Lesson returns `0`; no position returns `0`; positions are isolated between users; verify with `cd backend && ./gradlew --no-daemon test`.
- [x] 2.3 Update the `progress-tracking` rows in `docs/testing.md` with the new backend test names; verify the referenced test methods exist.

## 3. Frontend: player start and per-Lesson progress

- [x] 3.1 In `frontend/src/features/progress/youtube.ts`, add a `startSeconds` option and include `start` in `playerVars` only when greater than zero; extend `youtube.test.ts` to assert `playerVars.start` is set/omitted; verify with `cd frontend && npm test`.
- [x] 3.2 In `frontend/src/features/progress/LessonPlayer.tsx`, add a `startSeconds` prop and forward it to `createYouTubePlayer`; update `LessonPlayer.test.tsx` to assert it is passed through; verify with `cd frontend && npm test`.
- [x] 3.3 Add `resumePositionSeconds` to `LessonProgress` in `frontend/src/features/progress/types.ts` and update the fixtures in `api.test.tsx`; verify with `cd frontend && npm test`.
- [x] 3.4 Add `frontend/src/features/progress/format.ts` with `lessonWatchedPercent(maxWatchedSeconds, durationSeconds)` (clamped to 0–100, `0` when duration is unknown) plus `format.test.ts`; verify with `cd frontend && npm test`.
- [x] 3.5 Extract `LessonRow` and `LessonStateBadge` from `CourseDetailPage.tsx` into `frontend/src/features/progress/LessonRow.tsx` and show the watched percentage and a progress bar in each row; add `LessonRow.test.tsx` and confirm `CourseDetailPage.tsx` is under 300 lines; verify with `cd frontend && npm test`.
- [x] 3.6 In `CourseDetailPage.tsx`, mount `LessonPlayer` only once the course progress query has resolved (falling back to `startSeconds = 0` on error) and pass the selected Lesson's `resumePositionSeconds`; extend `CourseDetailPage.test.tsx` to assert the start value reaches the player and the per-Lesson percentage renders; verify with `cd frontend && npm test`.
- [x] 3.7 Update the `progress-tracking` rows in `docs/testing.md` with the new frontend test names; verify the referenced test files exist.

## 4. End-to-end and docs

- [x] 4.1 Extend `tests/support/youtube.ts` to capture the created player's `playerVars` (including `start`) and expose them on the stub; verify existing playback specs still pass with `npm run test:e2e tests/flow-3-study.spec.ts`.
- [x] 4.2 Add `tests/flow-9-lesson-resume.spec.ts` covering resume of an in-progress Lesson, restart at/after the threshold, and the per-Lesson percentage/bar in the list; verify with `npm run test:e2e tests/flow-9-lesson-resume.spec.ts`.
- [x] 4.3 Update `docs/testing.md` with the new `progress-tracking` e2e entries and a FLOW-9 row; verify the referenced spec file exists and the rest of the document still renders.

## Workflow follow-up

- Run `make lint` (frontend ESLint, `openspec validate --changes --strict`, agent-config validation) and fix any findings.
- Run the `code-reviewer-frontend` and `code-reviewer-java` subagents on the finished change and resolve findings before opening the PR.
- Open one PR for this change from a branch cut off the integration branch.
- Archive the change after the project's review requirements are satisfied.
