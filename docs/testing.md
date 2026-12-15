# Testing

How the test suites are organized, how to run each one, and the mapping between
the capability specs under `openspec/specs/` and the tests that cover them.

## Suites and how to run them

| Suite | Location | Command | Notes |
| --- | --- | --- | --- |
| Lint and config | frontend + `openspec/` + `.opencode/` | `make lint` | Frontend ESLint, `openspec validate --changes --strict`, `./scripts/validate-agent-config.sh` |
| Backend unit, arch, integration | `backend/src/test/java/` | `make test` or `cd backend && ./gradlew --no-daemon test` | Integration tests use Testcontainers, so Docker must be running |
| Backend full gate | `backend/` | `cd backend && ./gradlew --no-daemon build` | Adds JaCoCo coverage, Checkstyle, Spotless, ArchUnit |
| Backend mutation | `backend/` | `cd backend && ./gradlew --no-daemon pitest` | PIT; not part of `build`/`check` |
| Frontend unit | `frontend/src/**/*.test.ts(x)` | `cd frontend && npm test` | Vitest + Testing Library on jsdom, coverage-enforced |
| End-to-end | `tests/*.spec.ts` | `npm run test:e2e` | Playwright; needs a running stub stack |

`make test` runs the backend and frontend suites. `make lint` is the CI config gate.

### Running the end-to-end suite

Playwright drives the real frontend on `http://localhost:5173` against the
backend on `http://localhost:8080`. Start the stack with the stub YouTube
profile so course flows need no API quota, then run the specs:

```sh
SPRING_PROFILES_ACTIVE=stub npm run dev   # Postgres + backend + frontend
npm run test:e2e                          # in another terminal
```

Specs run serially (`workers: 1`) because the interim Basic-auth app is
single-user: one spec's course would otherwise leak into another's list.

## Coverage gates

Coverage is enforced in CI, so untested code fails before review. Thresholds are
a ratchet below the current level, not a target. Details live in
`docs/development.md` §"Coverage gates".

- **Backend** — JaCoCo runs on `test`; `./gradlew --no-daemon build` fails when
  line coverage drops below **80%**. Thresholds and the
  `UlearnBackendApplication` exclusion are in `backend/build.gradle.kts`; reports
  land in `backend/build/reports/jacoco/test/`.
- **Frontend** — Vitest's v8 provider fails when statements, branches, functions,
  or lines drop below **80%**. Thresholds and exclusions are in
  `frontend/vite.config.ts`; reports land in `frontend/coverage/`.
- **Mutation (PIT)** — `mutationThreshold = 70`, `coverageThreshold = 80`, wired
  into the CI `backend` job but not the everyday build. Reports land in
  `backend/build/reports/pitest/`.

## Spec-to-test mapping

Paths are given relative to the repository root. Backend integration tests extend
`com.ulearn.BaseIntegrationTest` and live under
`backend/src/test/java/com/ulearn/`.

### user-accounts

| Requirement / scenario | Covering tests |
| --- | --- |
| **Authenticated, owner-scoped access** — owner access is scoped to the authenticated user | Backend: `accounts/internal/AccountUserDetailsServiceTest`, `accounts/internal/CurrentUserProviderImplTest`, `accounts/internal/OwnershipGuardImplTest`, `accounts/web/AccountSecurityTest`, `config/BootstrapSecretLoggingTest` (secret never logged). Owner scoping is also asserted in every capability integration test: `catalog/internal/CourseCatalogIntegrationTest#returnsNotFoundForCourseOwnedByAnotherIdentity`, `#rejectsUnauthenticatedRequests`; `progress/internal/ProgressTrackingIntegrationTest#progressIsIsolatedBetweenUsers`; `plans/internal/PlansIntegrationTest#listsOnlyTheOwnersPlans`, `#rejectsPlanForForeignOrMissingCourse`; `compilations/internal/CompilationsIntegrationTest#listsOnlyOwnersCompilations`, `#rejectsForeignOrMissingCompilation`; `sharing/internal/SharingIntegrationTest#deniesSharingAndListingForeignResources`, `#rejectsAnonymousShareManagement`. Frontend: `shared/auth/RequireAuth.test.tsx`, `features/auth/LoginPage.test.tsx`, `shared/auth/store.test.ts`. E2E: `tests/flow-1-auth.spec.ts`. |

### course-catalog

| Requirement / scenario | Covering tests |
| --- | --- |
| **Add a playlist as a Course by URL** — FLOW-2 — add a playlist and view its Lessons | Backend: `catalog/internal/CourseCatalogIntegrationTest#addsPlaylistAsCourseWithOrderedLessons`, `#rejectsNonPlaylistUrl`, `#rejectsMissingUrlBody`, `#rejectsDuplicateCourseForSamePlaylist`, `#createsCourseWithNoLessonsForEmptyPlaylist`; `catalog/youtube/PlaylistUrlTest`; `catalog/youtube/YouTubeDataApiClientTest`; `catalog/youtube/stub/StubYouTubeClientTest`; `catalog/internal/PlaylistSnapshotServiceTest`. Frontend: `features/courses/CourseListPage.test.tsx`, `features/courses/CourseDetailPage.test.tsx`, `features/courses/errors.test.ts`, `features/courses/format.test.ts`. E2E: `tests/flow-2-add-course.spec.ts`. |
| **Re-sync course content** — FLOW-8 — re-sync reflects playlist changes | Backend: `catalog/internal/CourseCatalogIntegrationTest#resyncAddsNewVideosAndMarksRemovedOnesUnavailable`; `progress/internal/ProgressTrackingIntegrationTest#completionRevokedAndProgressRecomputedWhenResyncAddsNewLesson`; `progress/internal/ProgressTrackingIntegrationTest#manualCompletionOfUnavailableLessonCountsTowardProgress`. E2E: **uncovered — follow-up**, see below. |

### progress-tracking

| Requirement / scenario | Covering tests |
| --- | --- |
| **Automatic progress in the embedded player** — FLOW-3 — watch a Lesson to completion | Backend: `progress/internal/ProgressTrackingIntegrationTest#recordsCompletionWhenWatchedToThreshold`, `#recordsInProgressForPartialWatch`, `#repeatedHeartbeatsAreIdempotentAndMonotonic`; `progress/persistence/LessonProgressPersistenceTest`. Frontend: `features/progress/LessonPlayer.test.tsx`, `features/progress/useHeartbeatTimer.test.ts`, `features/progress/youtube.test.ts`, `features/progress/api.test.tsx`. E2E: `tests/flow-3-study.spec.ts`. |
| **Manual progress adjustment** — FLOW-4 — manually mark and clear a Lesson | Backend: `progress/internal/ProgressTrackingIntegrationTest#manualMarkTakesPrecedenceOverAutomaticTracking`, `#clearingManualMarkReturnsToAutomaticTracking`, `#manualCompletionOfUnavailableLessonCountsTowardProgress`, `#returnsNotFoundForUnknownLesson`. Frontend: `features/progress/api.test.tsx`, `features/courses/CourseDetailPage.test.tsx`. E2E: `tests/flow-4-manual-progress.spec.ts`. |
| **Course progress and completion** — progress reflects completed Lessons | Backend: `progress/internal/ProgressTrackingIntegrationTest#courseProgressIsCompletedOverAllLessons`, `#emptyPlaylistProgressIsUndefined`, `#courseCompleteOnlyWhenAllLessonsComplete`, `#progressIsIsolatedBetweenUsers`. Frontend: `features/courses/CourseDetailPage.test.tsx` (empty-course undefined progress). |
| **Lesson playback position tracking** — record the latest position separately from completion | Backend: `progress/persistence/LessonProgressPersistenceTest#recordAutomaticTracksLatestPositionSeparatelyFromMax`, `#recordAutomaticClampsPositionToDuration`, `#recordAutomaticKeepsMaxWatchedMonotonicWhilePositionMovesBack`; `progress/internal/ProgressTrackingIntegrationTest#heartbeatRecordsTheResumePosition`, `#resumePositionsAreIsolatedBetweenUsers`. Frontend: `features/progress/youtube.test.ts` (`playerVars.start`), `features/progress/LessonPlayer.test.tsx` (start forwarded), `features/courses/CourseDetailPage.test.tsx` (start reaches the player). E2E: `tests/flow-9-lesson-resume.spec.ts`. |
| **Resume playback at the last position** — resume an in-progress Lesson, restart near-end/completed | Backend: `progress/internal/ProgressTrackingIntegrationTest#courseProgressReturnsTheRecordedResumePosition`, `#resumePositionRestartsAtOrAfterTheCompletionThreshold`, `#completedLessonResumesFromTheBeginning`, `#lessonWithoutPositionResumesFromTheBeginning`. Frontend: `features/progress/LessonPlayer.test.tsx`, `features/courses/CourseDetailPage.test.tsx`. E2E: `tests/flow-9-lesson-resume.spec.ts`. |
| **Per-Lesson progress visibility** — watched percentage and bar in the lesson list | Frontend: `features/progress/format.test.ts`, `features/progress/LessonRow.test.tsx`, `features/courses/CourseDetailPage.test.tsx`. E2E: `tests/flow-9-lesson-resume.spec.ts`. |

### study-plans

| Requirement / scenario | Covering tests |
| --- | --- |
| **Goals and Study Plans** — set a Goal and create a Study Plan | Backend: `plans/internal/PlansIntegrationTest#createsAndReplacesTheGoal`, `#rejectsInvalidGoalTargets`, `#deletesTheGoalAndReportsMissingGoal`, `#rejectsGoalForForeignOrMissingCourse`, `#createsPlanWithDerivedPace`, `#rejectsPlanWithTargetBeforeStartOrInvalidCommitment`, `#updatesPlanAndRecomputesStatus`, `#deletesPlanAndReportsMissingPlan`, `#rejectsPlanForForeignOrMissingCourse`, `#listsOnlyTheOwnersPlans`. Frontend: `features/plans/api.test.tsx`, `features/plans/GoalForm.test.tsx`, `features/plans/PlanForm.test.tsx`, `features/plans/PlansPage.test.tsx`, `features/plans/format.test.ts`. E2E: `tests/flow-5-plans.spec.ts`. |
| **Plan-versus-actual status** — FLOW-5 — plan status follows actual progress | Backend: `plans/internal/PlansIntegrationTest#reportsBehindScheduleWithShortfall`, `#reportsOnTrackWhenActualMeetsExpected`, `#reportsAheadWhenActualExceedsExpected`, `#reportsCompletedWhenCourseReachesThePlanTarget`; `plans/internal/PlanStatusCalculatorTest`. Frontend: `features/plans/StatusPanel.test.tsx`. E2E: `tests/flow-5-plans.spec.ts`. |

### course-compilations

| Requirement / scenario | Covering tests |
| --- | --- |
| **Build and manage a Compilation** — FLOW-6 — build a Compilation from owned Courses | Backend: `compilations/internal/CompilationsIntegrationTest#createsAndListsOwnedCompilations`, `#addsRemovesAndReordersMembers`, `#rejectsNotOwnedAndDuplicateAdds`, `#rejectsInvalidReorder`, `#rejectsRemovingCourseNotInCompilation`, `#renamesAndChangesVisibility`, `#rejectsMissingTitle`, `#deletesCompilationWithoutDeletingCourses`, `#hidesSoftDeletedMembersWithoutBreakingTheCompilation`, `#reordersVisibleMembersWhenMemberIsHidden`; `compilations/internal/CompilationsHiddenMemberCommitTest`. Frontend: `features/compilations/api.test.tsx`, `features/compilations/CompilationsPage.test.tsx`, `features/compilations/CompilationDetailPage.test.tsx`. E2E: `tests/flow-6-compilations.spec.ts`. |
| **Weighted Compilation progress** — weighted progress across members | Backend: `compilations/internal/CompilationsIntegrationTest#reportsWeightedProgressAcrossMembers`, `#reportsNullProgressWhenMembersHaveNoLessons`. Frontend: `features/compilations/CompilationDetailPage.test.tsx` (weighted progress), `features/compilations/CompilationsPage.test.tsx` (member count + weighted progress). |

### sharing

| Requirement / scenario | Covering tests |
| --- | --- |
| **Create and revoke share links** — FLOW-7 — share, view anonymously, and revoke | Backend: `sharing/internal/SharingIntegrationTest#createsCourseShareAndServesContentsAnonymously`, `#makesResourceShareableAndListsActiveLinksOnce`, `#unknownAndRevokedTokensAreNotFound`, `#onlyOwnerCanRevokeShare`, `#privateResourceAndItsLinksAreNotFound`, `#createsCourseShareWithCustomSlug`, `#blankSlugFallsBackToGeneratedToken`, `#rejectsDuplicateSlugsCaseInsensitively`, `#rejectsInvalidSlugs`, `#revokedCustomSlugStopsResolving`; `sharing/internal/ShareServiceTest`. Frontend: `features/sharing/ShareDialog.test.tsx`. E2E: `tests/flow-7-sharing.spec.ts`. |
| **Public read-only view** — shared view excludes progress | Backend: `sharing/internal/SharingIntegrationTest#sharesCompilationContentsWithoutProgress`, `#hidesSoftDeletedMemberFromSharedCompilationContents`, `#reflectsUpdatedCourseContents`, `#shareTouchesOnlyTheTargetResource`, `#compilationPrivateSwitchRevokesItsLinks`. Frontend: `features/sharing/PublicSharePage.test.tsx`. E2E: `tests/flow-7-sharing.spec.ts`. |

### build-and-delivery

| Requirement / scenario | Covering tests |
| --- | --- |
| **Single repository with scripted, containerized build** — one-command local stack | No automated test asserts this scenario. Exercised indirectly by the scripts in `scripts/` (`setup.sh`, `build.sh`, `run.sh`) and the CI `docker` job (`.github/workflows/ci.yml`, `docker compose build`). |
| **Path-filtered CI with agent-config validation** — agent-only pull request skips the heavy jobs | No automated test asserts the path-filter behavior itself. Enforced by `.github/workflows/ci.yml` (`changes` job via `dorny/paths-filter`, `agent-config` job) and validated locally by `./scripts/validate-agent-config.sh` (part of `make lint`). |

### visual-language

| Requirement / scenario | Covering tests |
| --- | --- |
| **Glass material reserved for functional chrome** — nav, dialogs, menus, and toasts use the glass material; content surfaces stay opaque | Frontend: `shared/layout/AppLayout.test.tsx` (sticky header holding the floating glass nav pill), `components/ui/ui.test.tsx` (dialog carries `glass`; `Card` does not; toast host mounts), `shared/layout/AccountMenu.test.tsx` (dropdown menu carries `glass`). |
| **Ambient gradient backdrop** — present, fixed, and themed | Manually verified in the browser. `frontend/src/index.css` renders a fixed `body::before` layer (`position: fixed; inset: 0; z-index: -1`) built from accent-tinted radial gradients over `--bg`; the light and dark variants follow `--accent-bg`, and the layer stays in place while content scrolls. |
| **Accessibility and support fallbacks** — reduced transparency, increased contrast, unsupported blur | Manually verified, CSS-only: jsdom cannot evaluate media queries or `@supports`. In `frontend/src/index.css`, `@media (prefers-reduced-transparency: reduce)` and `@supports not ((backdrop-filter: blur()) or (-webkit-backdrop-filter: blur()))` render the glass surfaces opaque over `--bg`, and `@media (prefers-contrast: more)` strengthens the glass border and tint. |
| **Glass material in real chrome** — floating glass nav pill with content scrolling beneath, translucent dialog, account menu, and toast | E2E: `tests/glass-chrome.spec.ts`. |

## Flow-to-spec (Playwright) mapping

Each user flow from the PRD (`FLOW-1`…`FLOW-9`) has one Playwright spec, except
FLOW-8, which has no spec on this branch.

| Flow | Description | Playwright spec |
| --- | --- | --- |
| FLOW-1 | Sign in / sign out | `tests/flow-1-auth.spec.ts` |
| FLOW-2 | Add a course by URL | `tests/flow-2-add-course.spec.ts` |
| FLOW-3 | Study a lesson with automatic progress | `tests/flow-3-study.spec.ts` |
| FLOW-4 | Adjust progress manually | `tests/flow-4-manual-progress.spec.ts` |
| FLOW-5 | Set a goal and a study plan | `tests/flow-5-plans.spec.ts` |
| FLOW-6 | Build a compilation | `tests/flow-6-compilations.spec.ts` |
| FLOW-7 | Share a course/compilation and view it publicly | `tests/flow-7-sharing.spec.ts` |
| FLOW-8 | Re-sync a course | **uncovered — follow-up** |
| FLOW-9 | Resume a lesson from where it stopped | `tests/flow-9-lesson-resume.spec.ts` |
| — | App shell smoke | `tests/smoke.spec.ts` |

## Uncovered scenarios and follow-ups

- **FLOW-8 re-sync — no end-to-end spec.** The re-sync scenario is covered on the
  backend (`CourseCatalogIntegrationTest#resyncAddsNewVideosAndMarksRemovedOnesUnavailable`,
  `ProgressTrackingIntegrationTest#completionRevokedAndProgressRecomputedWhenResyncAddsNewLesson`)
  and unit-tested on the frontend, but there is no `tests/flow-8-*.spec.ts` on this
  branch. Follow-up: add a Playwright spec that clicks Re-sync and asserts the new
  and removed lessons plus preserved progress.
- **Full app walkthrough — no spec.** The PRD calls for one Playwright spec that
  walks the whole app after the per-flow specs; it is not present on this branch.
  Follow-up: add the walkthrough spec alongside the FLOW-8 spec.
- **build-and-delivery CI behavior — no automated test.** The path-filtered CI and
  agent-only-request behavior are configuration, not code, and are not asserted by
  a test; they are verified by inspecting `.github/workflows/ci.yml` and running
  `./scripts/validate-agent-config.sh` locally.
- **user-accounts — no dedicated integration test.** Owner scoping has no
  `UserAccountsIntegrationTest`; it is asserted through the owner-scoping cases in
  each capability's integration test (see the user-accounts table above). This is a
  deliberate reuse of the shared `BaseIntegrationTest` context, recorded here so the
  gap is visible rather than assumed.
