# Tasks

## 1. OpenSpec

- [x] 1.1 Add the `add-resync-ui` change with a `course-catalog` delta; verify `openspec validate --changes --strict` passes.

## 2. Backend stub test hook

- [x] 2.1 Make `StubYouTubeClient` fixture state mutable (ConcurrentHashMap + copy-on-write lists) while keeping the documented fixture ids and outcomes.
- [x] 2.2 Add a `@Profile("stub")` `@RestController` that adds and removes a video in a fixture playlist.
- [x] 2.3 Unit-test the fixture mutation and the controller wiring; verify the controller is guarded to the `stub` profile.
- [x] 2.4 Document the stub test endpoint in `docs/api/catalog.md`.

## 3. Frontend re-sync action

- [x] 3.1 Add `useResyncCourse(courseId)` posting to `/api/courses/{id}/resync` and invalidating the course and progress queries.
- [x] 3.2 Add the Re-sync button to the course detail header with a spinner and disabled state while in flight.
- [x] 3.3 Map `503` to "YouTube is busy, try again later" and `404` to a toast.
- [x] 3.4 Unit-test the mutation and the button states (spinner/disabled, success refetch, error toast).

## 4. Verification

- [x] 4.1 Run `make lint`, `make test`, `./gradlew --no-daemon build` (backend), and `npm run build` (frontend).
- [x] 4.2 Run the frontend and Java reviewer subagents and resolve findings.
- [x] 4.3 Open the pull request referencing `Closes #62`; do not merge.

## Workflow follow-up

- Add a FLOW-8 Playwright spec that drives the stub test hook end to end.
- Archive this change after review and sync the `course-catalog` main spec.
