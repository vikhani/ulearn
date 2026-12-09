# Project Build Log

`Current Status`
=================
**Last Updated:** 2026-12-09 09:37
**Tasks Completed:** 28
**Current Task:** TASK-26 Complete

----------------------------------------------

## Session Log

### 2026-12-09 — TASK-26: Document the sharing API (FLOW-7)

- Added `docs/api/sharing.md` in the style of the other API docs: the six share endpoints (`POST`/`GET` under `/api/courses/{id}/shares` and `/api/compilations/{id}/shares`, `DELETE /api/shares/{id}`, anonymous `GET /api/public/shares/{link}`), the shared `ShareView` shape, the token/alias model (256-bit `SecureRandom` base64url token stored only as a SHA-256 hash and returned once; optional owner-chosen slug stored plaintext, case-insensitively unique, 3-32 chars `[A-Za-z0-9_-]`, reserved words rejected, capped below token length — ADR-0010), visibility semantics (private default; sharing flips to `SHARED`; going private revokes every active link), the public read-only guarantees (no progress, no import, no owner data; `404` on unknown/revoked/private), the `application/problem+json` error table, and the `shares` table (incl. the `lower(slug) WHERE slug IS NOT NULL AND revoked_at IS NULL` unique index). Cross-linked from the API reference table in `docs/development.md`.
- Verified every example against the running backend with `curl`: create generated (`201`, relative `/s/<43-char-token>`, `slug` null) and aliased (`201`, `/s/<alias>`); anonymous resolve of a course (contents only, no progress) and a compilation; list (`url` null for generated links); duplicate alias `409 Share link taken`; malformed and reserved alias `400 Invalid share link`; revoke `204` then public `404`; already-revoked `404`; management without credentials `401`; and private-revokes-links (set `PRIVATE` → link `404` and list empty). Corrected the draft to match observed output: default `url` is relative, and sharing errors emit only `title`/`status`/`detail` (no `instance`).
- Playwright smoke of the public page: `/s/sharing-doc-smoke` rendered the read-only course view (lessons + durations + YouTube links, "Read-only view. Progress is not shared, and there is nothing to import."), console clean (`TASK-26-1.png`); after revoke the same URL showed "This link isn't available" with the expected single `404` console entry (`TASK-26-2.png`).
- Also fixed `scripts/dev.sh`: the empty `boot_run_args` array tripped `set -u` under macOS bash 3.2 (`boot_run_args[@]: unbound variable`), so the backend never started on a default (no-profile) run. Guarded the expansion; `npm run dev` now boots the default (real YouTube) profile.
- No production code changed. Frontend unaffected by the docs; root docs are not covered by Prettier (config lives in `frontend/`), matching the existing API docs.

### 2026-12-08 — TASK-34: Hide soft-deleted member courses in compilations (debt fix, FLOW-6)

- Fixed the logged FLOW-6/catalog gap: a compilation whose member Course was soft-deleted made `GET /api/compilations` return `404 Course not found` for the whole list. Root cause: `CompilationService.toView` resolved each member through `courseCatalog.getCourse(...)`, which throws for a soft-deleted Course; the same happened for public shares via `CompilationContentsService`.
- `CompilationService.toView` and `CompilationContentsService` now skip members the catalog reports not found, renumbering the visible members' positions so the view stays contiguous (ADR-0006: hidden, not dangling). Progress aggregates only over visible members, and `reorderCourses` now reorders only the visible members (keeping hidden ones after them) so reordering no longer 400s once a member is hidden.
- Second, subtle defect surfaced by a live smoke: catching `CourseNotFoundException` across the catalog's `@Transactional` proxy marked the transaction rollback-only, so commit threw `UnexpectedRollbackException` (500). Fixed by adding `noRollbackFor = CourseNotFoundException.class` to `CourseService.getCourse` and `getCourseContents` — an expected not-found read must not poison the transaction. Member resolution also wraps the progress lookup so a member that vanishes mid-read is still hidden rather than 404-ing.
- Tests: behavioral `hidesSoftDeletedMembersWithoutBreakingTheCompilation` and `reordersVisibleMembersWhenMemberIsHidden` in `CompilationsIntegrationTest`; a shared-contents case in `SharingIntegrationTest`; and a non-transactional commit-level test `CompilationsHiddenMemberCommitTest` covering the list and the shared view, hard-deleting its committed rows so the shared DB is left clean (a `@Transactional` test cannot catch the rollback-only-at-commit failure).
- Verification: `./gradlew build` green (checkstyle/spotless/ArchUnit/tests). Live smoke against the stub stack: `GET /api/compilations` → 200 (1 member) and `GET /api/public/shares/{token}` → 200 (1 member) after soft-deleting a member.

### 2026-11-29 — TASK-33: Custom share-link aliases (FLOW-7)

- Backend: Flyway `V9__share_slugs.sql` adds a nullable `slug` with a case-insensitive unique index (`lower(slug) WHERE slug IS NOT NULL`). `ShareEntity` carries the slug (plaintext, because it must resolve directly); the generated token stays hash-only and `token_hash` is still always populated, so the hash invariant is untouched. Slugs are capped at 32 chars so they can never equal a 43-char generated token.
- New config `ulearn.sharing.url-base` (`SHARING_URL_BASE`): blank returns a relative `/s/<link>` (local/test back-compat), set builds an absolute `${base}/s/<link>`. Added to `application.properties`, `.env.example`, `docker-compose.yml`, and the `docs/development.md` config table.
- `SharingService`/`ShareController` accept an optional `{"link": "<alias>"}` body (blank/absent → generated token). `ShareTokens` validates (`[A-Za-z0-9_-]{3,32}`, reserved-word set) and normalizes. `ShareValidationException` → 400 `Invalid share link`; `DuplicateShareLinkException` → 409 `Share link taken`. `ShareView` gains `slug`, and listing returns a reconstructable `url` for aliased links (null for generated). `GET /api/public/shares/{link}` now resolves an alias or a token.
- Frontend: `ShareDialog` has an optional "Custom link (optional)" field, surfaces the server 400/409 message via the toast, and the active-link list shows an aliased link's `/s/<slug>` path. `api.ts` sends `{ link }`; `types.ts`/fixtures carry `slug`.
- Tests: `SharingIntegrationTest` (create-by-alias, anonymous reopen, case-insensitive duplicate 409, invalid 400, revoked alias 404, blank→token) and a new `ShareServiceTest` (absolute vs relative url, slug validation, duplicate). Vitest adds custom-slug creation + list display (173 pass). Playwright adds an alias happy-path + duplicate test (18 pass). `./gradlew build`, `tsc -b`, `oxlint`, and `openspec validate --changes --strict` all clean.
- Docs: added a `sharing` spec requirement "Custom share link alias" and clarified the unguessable-token scenario; new `docs/adr/0010-custom-share-link-aliases.md` records that aliases are guessable by design and expose contents only (ADR-0002).
- Smoke: signed in, created `smoke-link-…` via the dialog (`TASK-33-1.png`), opened it in a fresh anonymous context — read-only contents, no progress, console clean (`TASK-33-2.png`). Wire check via `curl`: create 201 with `slug`, list includes it, duplicate 409, invalid 400, public 200 with no progress.

### 2026-11-29 — TASK-25: FLOW-7 e2e (share, anonymous view, revoke returns 404)

- Extended `tests/flow-7-sharing.spec.ts` with the spec's missing error path: a fresh `browser.newContext()` (no cookies/credentials) opens `/s/this-token-does-not-exist` and asserts the not-found heading `This link isn't available`. The existing happy-path test already covered create → open anonymously (contents only, no progress/import) → revoke → 404.
- Role/label selectors throughout, no fixed timeouts; the anonymous visitor runs in its own context so the owner session cannot leak in.
- Verification: full Playwright suite passes (18 specs: auth, add-course, study, manual-progress, plans, compilations, sharing, smoke); backend `./gradlew --no-daemon test` BUILD SUCCESSFUL; 171 Vitest tests pass (92.31% statements); `tsc -b` and `oxlint` clean. Root-level specs are not covered by Prettier (config lives in `frontend/`), so the file keeps the existing single-quote/no-semicolon style.
- Smoke: Playwright MCP (agent-browser CLI not installed) opened `/s/this-token-does-not-exist` — the not-found state renders, the only console entry is the expected 404 from the public-share fetch. Screenshot: `.agent/screenshots/TASK-25-1.png`.
- Note: the full suite initially failed in FLOW-6 because the local dev DB still held the orphaned "Agentic Development" compilation whose member Course had been soft-deleted (the exact latent issue logged under TASK-24). Removed that leftover smoke membership; the suite then passes. The underlying FLOW-6/catalog gap is unchanged and still tracked for a follow-up, not fixed here.

### 2026-11-28 — TASK-24: Wire FLOW-7 (share to anonymous view to revoke, no mocks)

- Verification slice: grepped `src/features/sharing` for fake tokens/placeholder contents — every `mock`/`fixture` reference lives only in the two Vitest files; production sharing uses the real `api` client, so no stubs needed removing.
- agent-browser walk with two sessions (owner + fresh anonymous browser): created a course link (`.agent/screenshots/TASK-24-1.png`), opened it anonymously — contents only, no progress/import, console clean (`TASK-24-2.png`); created a compilation link (`TASK-24-3.png`) and opened it anonymously (`TASK-24-4.png`); revoked the course link and reopened anonymously → 404 (`TASK-24-5.png`); renamed the compilation to "Smoke Bundle v2" and confirmed the still-active link reflected the new title (`TASK-24-6.png`); set the compilation private and reopened anonymously → 404 (`TASK-24-7.png`).
- Fixed a gap found on the visibility path: `useUpdateResourceVisibility` now also invalidates the resource's shares query, and `ShareDialog` clears the one-time URL when going private — previously the dialog kept showing a revoked link after "Private" (the backend had already revoked it; verified `GET .../shares` empty and the public token 404). Added a Vitest case covering the refreshed active-link list.
- Verified every acceptance path against the real stub backend with `curl`: create returns a `/s/<43-char base64url>` URL, public view excludes progress/owner data, revoke and private both 404 the token, and an owner rename is reflected on the next anonymous read.
- Verification: backend `./gradlew build` passes (up-to-date); 170 Vitest tests pass; full Playwright suite (17 specs) passes; oxlint, prettier, and `tsc -b` clean.
- Note (out of FLOW-7 scope, logged not coded): a compilation whose member Course has been soft-deleted makes `GET /api/compilations` return `404 Course not found` for the whole list. It surfaced only from leftover smoke data (the e2e `removeAllCourses` in an earlier spec deleted the member); in a clean CI run no compilation outlives its member courses, so the suite is unaffected. Left for a FLOW-6/catalog task.

### 2026-11-28 — TASK-23: Share links, visibility controls, and public read-only view (FLOW-7)

- Backend `sharing` capability: Flyway `V7__shares.sql` (`shares` with unique indexed `token_hash`, `resource_type`, `resource_id`, `owner_id`, `revoked_at`; the migration also normalizes the unused `courses.visibility` value `PUBLIC` to `SHARED`). Tokens are 32 `SecureRandom` bytes as base64url (43 chars, 256 bits), stored only as a SHA-256 hex hash; the URL is returned once at creation.
- `com.ulearn.sharing.{api,internal,persistence,web}`: `SharingService`/`ShareService` plus purpose-built public DTOs (`PublicShareView`, `PublicCourseView`, `PublicCompilationView`, `PublicLessonView`) that physically cannot carry progress or owner data. `ShareController` serves create/list under courses and compilations and `DELETE /api/shares/{id}`; `PublicShareController` serves `GET /api/public/shares/{token}`. `/api/public/**` is the only non-health unauthenticated path in `SecurityConfig`.
- Ownership: creating/listing/revoking resolves the resource and compares its owner (`CourseContentsView`/`CompilationContentsView` are owner-independent contracts that expose owner id + visibility to sharing only). Private resources serve 404, as do unknown/revoked tokens.
- Visibility: `PATCH /api/courses/{id}` now accepts `{name?, visibility?}` (and `CourseView` exposes `visibility`); sharing a resource flips it to `SHARED`, and `CourseVisibilityChanged`/`CompilationVisibilityChanged` events make `ShareService` revoke every active link when the resource goes private. `CompilationContentsService` resolves compilation contents (ordered members + lessons) without an owner scope for the anonymous view.
- Frontend `src/features/sharing`: `api.ts` hooks (shares list/create/revoke, visibility, public lookup), `ShareDialog` (visibility toggle, create + copy-once URL, active-link list with revoke) wired through `ShareButton` on the course and compilation detail pages, and `PublicSharePage` at `/s/:token` (outside `RequireAuth`) rendering shared course/compilation contents read-only with no progress and no import. Added `visibility` to the frontend `Course` type.
- Tests: `SharingIntegrationTest` (11 scenarios: anonymous contents, token entropy/hash-only, shareable/list-once, foreign sharing denied, anonymous management 401, unknown/revoked 404, owner-only revoke, private-revokes-links, current contents, compilation contents without progress, private-by-default/one-resource isolation); Vitest for `ShareDialog` (4) and `PublicSharePage` (3); minimal happy-path `tests/flow-7-sharing.spec.ts` (create, open in a fresh anonymous context, revoke, 404).
- Verification: backend `./gradlew build` passes (new tests + checkstyle + spotless + JaCoCo); 168 Vitest tests pass (92.26% statements); full Playwright suite passes (17 specs, one retried flake in flow-3 that passes on rerun and standalone); `tsc -b` and `oxlint` clean.
- agent-browser smoke: signed in, opened the stub course, created a share (Shared pressed, URL shown once), opened the link in a second anonymous browser session — read-only lessons, no progress, console clean — then revoked and confirmed the anonymous page shows "This link isn't available". Screenshots: `.agent/screenshots/TASK-23-1.png` (anonymous public course view), `TASK-23-2.png` (Share dialog with created link).

### 2026-11-28 — TASK-22: Document the compilations API

- Added `docs/api/compilations.md` in the style of `catalog.md`/`progress.md`/`plans.md`: the eight compilation endpoints (method/path/request/response), the shared Compilation response shape, membership rules (owned-only, no duplicates, contiguous ordering, no copies), weighted progress (`completedLessons`/`totalLessons` summed across members; `null` when no lessons) with a worked `3 / 8 = 37.5%` example, the `application/problem+json` error envelope and status table, and the `compilations`/`compilation_courses` tables plus the delete-keeps-courses rule.
- Verified every example with `curl` against the running backend (stub profile): create (`201`, `updatedAt` null, `progress` null), list, detail, `PATCH` rename + `SHARED`, `DELETE` (`204` then `404`), add member, remove member (renumbered), reorder, weighted progress `3 of 8 = 37.5%`, null progress for an empty compilation, the `409` duplicate and `404` unknown/foreign cases, the `400` reorder/remove cases, the bean-validation `400` (`Validation failed`), and `401` without credentials; confirmed member Courses survive compilation deletion.
- Cross-linked the new doc from the "API reference" table in `docs/development.md`.
- No production code changed. Frontend `tsc -b` clean and 161 Vitest tests pass (92.9% statements). Root-level docs are not covered by Prettier (config lives in `frontend/`), matching the existing API docs.
- Smoke: `curl` against the running backend (non-UI task) — no screenshot.

### 2026-11-28 — TASK-21: FLOW-6 e2e (build, reorder, weighted progress, delete keeps courses)

- Added `tests/flow-6-compilations.spec.ts`: two serial cases. (1) Signs in with two seeded fixture courses, creates "Full-stack Foundations" through the dialog, adds both members, moves the larger course above the smaller, then marks 2 Study + 1 Deep-dive lesson via the progress API and asserts the ordered members (`1/5`, `2/3`) and the weighted aggregate `38%` / `3 of 8 lessons complete across members.` on both the detail panel and the `/compilations` card. (2) Creates a compilation, adds both members, then asserts the real backend rejects an unowned course (`404`) and a duplicate (`409`) with membership unchanged (checked through the API and after reload), deletes through the confirm dialog, and verifies both member courses still appear under `/courses`.
- Made weighted progress meaningful by adding a distinct-length stub playlist: `PLstubDeep01` ("Stub Deep-dive Playlist", five lessons) alongside the three-lesson `PLstubStudy01`. Updated `StubYouTubeClient` (+ its unit test) and the fixture table in `docs/api/catalog.md`.
- Extracted the shared e2e API plumbing (`apiBaseUrl`, `ownerAuthHeaders`) into `tests/support/api.ts`, refactored `tests/support/courses.ts` onto it (adding `markLessonComplete` and `DEEP_PLAYLIST_URL`), and added `tests/support/compilations.ts` (`removeAllCompilations`, `compilationMemberIds`).
- Role/label selectors only (`getByRole`/`getByLabel`), wait-for-DOM assertions and response waits instead of fixed timeouts, route-free error path driven against the real backend.
- Verification: full Playwright suite passes (16 tests, including the 2 new); backend `./gradlew build` passes (tests + Checkstyle + Spotless + JaCoCo, now 119 tests); 161 Vitest tests pass (92.9% statements); frontend `tsc` and `oxlint` clean; prettier applied to the new spec/support files.
- agent-browser walk against the stub backend: signed in, created "Smoke Compilation", added the Study (3) and Deep-dive (5) courses, moved Deep-dive to the top, marked progress to reach `38%` / `3 of 8`, and confirmed the list card showed `2 courses` / `38% complete`; console clean (Vite connect + React DevTools info only).
- Screenshots: `.agent/screenshots/TASK-21-1.png` (detail: reordered members with 1/5 and 2/3, weighted progress 38%), `TASK-21-2.png` (`/compilations` card showing 2 courses, 38% complete).

### 2026-11-28 — TASK-20: Wire FLOW-6 (create to members to weighted progress, no mocks)

- Verification slice: audited the FLOW-6 production path (`CompilationsPage`, `CompilationDetailPage`, `CompilationMembers`, `CompilationProgressPanel`, `features/compilations/api.ts`, backend `CompilationService`/`CompilationController`) for fake data and placeholder handlers — none; every `mock`/`fixture` reference lives only in Vitest files. No production change was needed.
- agent-browser walk against the real stub backend: created "Smoke Compilation", added both owned fixture courses, moved Practice above Study, marked one Study lesson complete (compilation list and detail recomputed 33% `2 of 6` → 50% `3 of 6`), then deleted the compilation through the confirm dialog; the list returned to the empty state and both courses remained in the library.
- Error paths via the real API: a duplicate add returns `409` "This course is already in the compilation" and the detail still shows the same two members in the same order; an unknown course returns `404` "Course not found" and membership is unchanged. The UI hides already-added courses so a duplicate cannot be selected.
- Console clean (Vite connect + React DevTools info only), no page errors. Verification: backend `./gradlew test --rerun-tasks` passes (118 tests); 161 Vitest tests pass (92.9% statements); full Playwright suite (14 tests) passes; oxlint, prettier, and `tsc` clean.
- Screenshots: `.agent/screenshots/TASK-20-1.png` (created compilation with both members), `TASK-20-2.png` (reordered members), `TASK-20-3.png` (weighted progress recomputed to 50%), `TASK-20-4.png` (deleted compilation, courses intact).

### 2026-11-28 — TASK-19: Compilation CRUD, members, and weighted progress

- Backend `compilations` capability: Flyway `V6__compilations.sql` (`compilations` with `owner_id`/`title`/`visibility` default `PRIVATE`; `compilation_courses` with composite PK `(compilation_id, course_id)` and `position`, so a course appears at most once); `com.ulearn.compilations.{api,internal,persistence,web}` exposing `CompilationsService`, `CompilationView`, `CompilationCourseView`, `CompilationProgressView`, `CompilationVisibility`.
- `CompilationService` resolves the owner via `CurrentUserProvider`, validates each member through `catalog.api.CourseCatalog` (foreign/missing course is a 404), rejects duplicates (409) and bad reorders (400), and computes weighted progress on read through `progress.api.ProgressTracking#getCourseProgress` (completed/total lessons summed across members, `null` when there are no lessons); `CompilationController` serves `GET/POST /api/compilations`, `GET/PATCH/DELETE /api/compilations/{id}`, `POST/DELETE /api/compilations/{id}/courses`, `PUT /api/compilations/{id}/courses/order`; `CompilationExceptionHandler` maps validation/conflict/not-found to `application/problem+json`. `compilations` was already listed in `ArchitectureTest`'s capabilities.
- Deleting a compilation removes only its membership rows and never the member courses.
- Frontend `src/features/compilations`: `api.ts` hooks (list/detail/create/update/delete/add/remove/reorder, member writes cache the updated compilation), `CompilationsPage` with a create dialog and weighted-progress cards, and `CompilationDetailPage` (rename, delete-with-confirm, weighted-progress panel, member add via a course picker, remove, and arrow reorder); replaced the `/compilations` `PlaceholderPage` route and added `/compilations/:id`.
- Tests: `CompilationsIntegrationTest` covers every `course-compilations/spec.md` scenario (created/list, missing title 400, rename + visibility, add/remove/reorder, not-owned and duplicate adds, weighted progress, null when empty, owner-only listing, foreign/missing 404, invalid reorder, delete-keeps-courses); Vitest covers `api`, `CompilationsPage`, and `CompilationDetailPage`; added `src/test/compilations.ts` fixtures.
- Verification: backend `./gradlew build` passes (118 tests, JaCoCo, spotless, checkstyle); 161 Vitest tests pass; full Playwright suite (14 tests) passes; oxlint, prettier, and `tsc` clean.
- agent-browser smoke against the stub backend: created "Smoke Bundle", added two courses, reordered them (Practice above Study), marked two lessons to show the weighted "33% · 2 of 6 lessons" panel, then deleted the compilation and reset progress; console clean (Vite/React DevTools info only).
- Screenshot: `.agent/screenshots/TASK-19-1.png` (detail page: weighted progress, ordered members, reorder/remove controls).

### 2026-11-28 — TASK-18: Document the plans and goals API

- Added `docs/api/plans.md` in the style of `catalog.md`/`progress.md`: the eight goal and study-plan endpoints (method/path/request/response), the one-goal/one-plan-per-course rule, the validation rules (goal date not in the past, percent `0`–`100`, plan target after start, weekly commitment ≥ 1), the derived `requiredPacePerWeek`/`expectedLessons`/`shortfallLessons` and the `ON_TRACK`/`AHEAD`/`BEHIND`/`COMPLETED` statuses with a worked example, the `application/problem+json` envelope (referencing the PRD conventions in `.agent/prd/PRD.md`), and the `goals`/`study_plans` tables.
- Verified every example with `curl` against the running backend (stub profile): goal create/replace/delete and its 404/400 cases, plan create/patch/delete, `GET /api/plans`, `Course not found`/`Goal not found`/`Plan not found` 404s, both bean-validation and service-validation 400s, and all four statuses (backdated the plan window in Postgres to reproduce `BEHIND`/`shortfall`).
- Cross-linked the API docs from a new "API reference" section in `docs/development.md`.
- No production code changed. Frontend `tsc -b`, `oxlint`, and 142 Vitest tests pass (96.04% statements). Prettier is not configured for root-level docs (config lives in `frontend/`), matching the existing API docs.
- Sandbox note: `frontend/node_modules` carried macOS (`darwin-arm64`) TypeScript binaries on this Linux arm64 host; installed the matching `@typescript/typescript-linux-arm64@7.0.2` with `--no-save` to run `tsc` (no repo files changed).
- Smoke: `curl` against the running backend (non-UI task) — no screenshot.

### 2026-11-25 — TASK-17: FLOW-5 e2e (behind, on track, ahead, completed)

- Rewrote `tests/flow-5-plans.spec.ts` into three serial cases: (1) set a goal, create a plan with a near target, assert the derived pace and the fresh plan's "On track", then reveal "Behind" with its shortfall; (2) drive a backdated plan from Behind to On track (1 lesson), Ahead (2), and Completed (3) by marking lessons through the real UI; (3) submit a past target date and assert the inline "The target date must be after the plan start" with no `POST …/plan` issued.
- A freshly created plan always starts its measurement window today, so it can never be behind on day one. Added `tests/support/db.ts` (a `pg` TCP helper reading `DB_HOST`/`DB_PORT`/`DB_USERNAME`/`DB_PASSWORD`/`DB_NAME` from the loaded `.env`) and `tests/support/plans.ts` (`backdatePlanStart`), which resets `study_plans.start_date` so the real backend computes the behind/on-track boundary (window 21 days, seven elapsed → expected exactly one lesson).
- `pg` + `@types/pg` added to root devDependencies; the helper talks to the DB over TCP so it also works against a CI service container (no Compose assumption).
- Role/label selectors only, no fixed timeouts (response/render waits), and the console assertion ignores only the expected goal/plan "none yet" 404 probes.
- Verification: full Playwright suite (14 tests) passes; 142 Vitest tests pass (96.04% statements); oxlint, prettier, and `tsc` clean.
- agent-browser walk: set a goal and created a plan ("On track", 1.5 lessons/week), backdated the window and reloaded ("Behind", "1 lesson behind schedule"), then marked all three lessons ("On track" → "Ahead" → "Completed", "Course complete — this plan is finished."); console clean (Vite/React DevTools info only).
- Screenshots: `.agent/screenshots/TASK-17-1.png` (fresh plan, On track), `TASK-17-2.png` (Behind with shortfall), `TASK-17-3.png` (Ahead at 2/3), `TASK-17-4.png` (Completed at 3/3).

### 2026-11-25 — TASK-16: Wire FLOW-5 (goal and plan to status, no mocks)

- Verification slice: audited the FLOW-5 production path (`CoursePlanTab`, `GoalForm`, `PlanForm`, `StatusPanel`, `PlansPage`, `features/plans/api.ts`, `CourseDetailPage` Plan tab, backend `PlanController`/`PlanService`/`PlanStatusCalculator`) for mocked goal/plan data or placeholder status — none; every `mock`/`fixture` reference lives only in Vitest files. No production change was needed.
- agent-browser walk against the real stub backend: signed in, set a date goal (`2030-01-01`), created a plan (`2030-06-01`, 2 lessons/week) and saw the derived "On track" status (`0 of 3 lessons`, 1284 days remaining), updated the target date to `2030-07-15` (time remaining recomputed to 1328 days), then deleted the plan — the form reset to "Create plan" and the status panel disappeared. Reloaded and confirmed the goal (date `2030-01-01`) persisted with no plan; `/plans` showed the empty state, then listed the plan with its derived status once recreated.
- States: a plan target date before the start (`2020-01-01`) rendered the inline "The target date must be after the plan start", and a goal percentage of `150` rendered "The target percentage must be between 0 and 100", both without a submit request and with the saved status unchanged. Console clean (Vite connect + React DevTools info only), no page errors.
- Verification: full Playwright suite (12 tests) passes; 142 Vitest tests pass (96.04% statements); backend 106 tests pass (`./gradlew test --rerun-tasks`, Jacoco/spotless/checkstyle clean); oxlint, prettier, and `tsc` clean.
- Screenshots: `.agent/screenshots/TASK-16-1.png` (empty goal/plan forms), `TASK-16-2.png` (goal saved + plan created, "On track"), `TASK-16-3.png` (plan updated), `TASK-16-4.png` (inline validation for out-of-range percent and past target date), `TASK-16-5.png` (goal persisted after reload), `TASK-16-6.png` (`/plans` listing the plan with derived status).

### 2026-11-25 — TASK-15: Goals and study plans with plan-versus-actual status (FLOW-5)

- Backend `plans` capability: Flyway `V5__plans.sql` (`goals`, `study_plans`, both one row per course); `com.ulearn.plans.{api,internal,persistence,web}` exposing `PlansService`, `GoalView`, `PlanView`, `PlanStatusView`; `PlanService` validates inputs and derives pace/status via `progress.api.ProgressTracking#getCourseProgress`; `PlanController` serves `GET/PUT/DELETE /api/courses/{courseId}/goal`, `GET/POST/PATCH/DELETE /api/courses/{courseId}/plan`, `GET /api/plans`; `plans` added to `ArchitectureTest`.
- Owner-only semantics via `CurrentUserProvider`; 400 via `PlanValidationException`, 404 for foreign/missing course and absent goal/plan. Fixed a stale test expectation (`requiredPacePerWeek` 0.25 for 1 remaining lesson over 4 weeks) and checkstyle/spotless nits.
- Frontend `src/features/plans`: `api.ts` hooks (`useGoal`/`usePlan` map the "none yet" 404 to `null`), `GoalForm` (date|percent, zod + react-hook-form), `PlanForm` (target date + weekly commitment), `StatusPanel` (on track / ahead / behind with shortfall / completed, pace, expected, time remaining), `CoursePlanTab`, and a `/plans` overview page. Added a "Plan" tab to `CourseDetailPage` and the `/plans` route.
- Used `useWatch` instead of `watch` so React Compiler/oxlint stays warning-free.
- Tests: `format`, `api`, `GoalForm`, `PlanForm`, `StatusPanel`, `PlansPage`, and a `CourseDetailPage` Plan-tab integration case; backend `PlansIntegrationTest` covers every study-plans/spec.md scenario.
- Added `tests/flow-5-plans.spec.ts`: seeds a course, sets a goal, creates a plan, asserts the derived "On track" status and the owner's `/plans` list; console assertion ignores only the expected goal/plan "none yet" 404 probes.
- Verification: backend `./gradlew build` passes (tests, JaCoCo, spotless, checkstyle); 142 Vitest tests pass (96.04% statements); full Playwright suite (12 tests) passes; oxlint, prettier, and `tsc` clean.
- agent-browser smoke: toggled goal type to percent and back (form switches), set a date goal, created a plan (`2 lessons/week`), and confirmed the "On track" status panel; console clean.
- Screenshot: `.agent/screenshots/TASK-15-1.png` (Goal form, Study plan form, and Plan status panel).

### 2026-11-25 — TASK-14: FLOW-4 e2e (manual mark wins, clear restores automatic)

- Rewrote `tests/flow-4-manual-progress.spec.ts` with three serial cases: (1) mark a lesson complete, reload, drive a below-threshold heartbeat that the manual mark survives, then clear it back to automatic; (2) an unavailable lesson marked complete counts toward progress; (3) a route-mocked `404` on the `PUT …/progress` shows the "This lesson is no longer in the course." toast and leaves the row and summary unchanged.
- Reused the existing `tests/support/youtube.ts` player stub to flush a real heartbeat deterministically. Added `resetManualProgress` to `tests/support/courses.ts` so each spec starts from a clean 0/N summary (progress rows outlive a soft-deleted course).
- The unavailable case uses `page.route` to flip one lesson's `available` flag in the course response; the manual mark and its progress counting still go through the real backend. The error case route-mocks only the failing `PUT` with CORS headers.
- Role/label selectors only (`getByRole`/`getByText`), response/request waits instead of fixed timeouts.
- Verification: full Playwright suite (11 tests) passes on two consecutive runs; 107 Vitest tests pass (97.65% statements); oxlint, prettier, and `tsc` clean. agent-browser walk: marked a lesson complete → 1/3 · 33%, cleared it → 0/3 automatic, and a patched 404 `PUT` produced the toast with the summary unchanged; console clean.
- Screenshots: `.agent/screenshots/TASK-14-1.png` (manually marked complete, 1/3 · 33%), `TASK-14-2.png` (cleared back to automatic, 0/3), `TASK-14-3.png` (404 toast, state unchanged).

### 2026-11-25 — TASK-13: Wire FLOW-4 (manual mark precedence and clear, no mocks)

- Verification slice: searched the FLOW-4 production path (`CourseDetailPage`, `LessonActions`, `features/progress/api.ts`, `useHeartbeatTimer`, backend `ProgressService`/`LessonProgressEntity`) for mocked mutations, fixture states, or placeholder logic — none; every `mock`/`stub` reference lives only in Vitest files. No production change was needed.
- agent-browser walk against the real stub backend with a browser-side `YT.Player` stub installed via `--init-script` (the sandbox blocks `googlevideo`, so production code is unchanged and nothing is committed). Marked lesson 1 complete → 1/3 · 33% with a manual override; played briefly (heartbeat `watchedSeconds:10`) and the mark held. Cleared the mark → 0/3; a later heartbeat (`watchedSeconds:20`) left the lesson In progress, confirming automatic tracking resumed. Re-marked and reloaded → 1/3 persisted.
- Unavailable lesson: set the third fixture lesson `available = false` in the DB, reloaded, marked it complete from the row action → 1/3 · 33% with "Unavailable — mark complete manually"; cleared it back to 0/3. Reverted the fixture row afterwards.
- Console clean (Vite connect + React DevTools info only), no page errors. Full Playwright suite (9 tests) passes; 107 Vitest tests pass; oxlint, prettier, and `tsc` clean.
- Screenshots: `.agent/screenshots/TASK-13-1.png` (manual mark), `TASK-13-2.png` (mark holds after heartbeat), `TASK-13-3.png` (cleared, automatic), `TASK-13-4.png` (unavailable lesson marked complete), `TASK-13-5.png` (unavailable lesson cleared).

### 2026-11-25 — TASK-12: Manual lesson mark and clear, including unavailable lessons

- Extended `src/features/progress/api.ts` with `useMarkLesson` (PUT `{completed}`) and `useClearLessonMark` (DELETE). Both write the server's returned lesson into the cached course progress (recomputing completed/total, percent, and completion), then invalidate the progress query so the server stays authoritative.
- Added `LessonActions`, an always-visible action group per lesson row: "Mark complete" when not complete, "Mark not complete" when complete, and "Clear manual mark" only when a manual override exists; buttons disable while a write is pending. Unavailable lessons get the same actions (their only completion path), and the row still shows "Unavailable — mark complete manually".
- 404 from a write shows a sonner toast ("This lesson is no longer in the course.") and leaves the row state and progress untouched; other failures show a retry toast. The row stays interactive.
- Tests: hook tests assert PUT/DELETE verbs, payload, cache rewriting, and invalidation; RTL tests cover the per-state action sets, marking an unavailable lesson (0/3 → 1/3 · 33%), clearing a manual mark back to automatic, and the 404 toast leaving UI unchanged.
- Added `tests/flow-4-manual-progress.spec.ts` (minimal happy path): mark complete → 1/3, reload persists, clear → 0/3, console clean. Fixed an affected selector in `tests/flow-3-study.spec.ts` (title button now needs `exact` so the new action labels don't collide).
- Verification: full Playwright suite (9 tests) passes; 107 Vitest tests pass (97.65% statements); backend `./gradlew test` passes; oxlint, prettier, and `tsc` clean.
- agent-browser smoke: set the study fixture's third lesson `available = false` in the DB, marked it complete from the row action — badge flipped to Complete, summary to 1/3 · 33%, `manualOverride: true` via the API — then cleared it back to 0/3 and confirmed persistence after reload. Console clean.
- Screenshot: `.agent/screenshots/TASK-12-1.png` (unavailable lesson manually completed, 1/3 · 33%, action group).

### 2026-11-25 — TASK-11: FLOW-3 e2e (play to completion, progress persists)

- Added `tests/flow-3-study.spec.ts` (serial). Happy path: signs in, opens a seeded fixture course, drives the player to the completion threshold, asserts the lesson badge flips to Complete, the summary advances by one, and both survive a reload. Error path: `page.route` fails the first `POST …/heartbeat` with a 500; the page shows no crash, then a later successful heartbeat completes the lesson.
- Added `tests/support/youtube.ts`, which installs a controllable `YT.Player` stub via `page.addInitScript` before app scripts run. Specs set `currentTime` and emit playing/paused states to flush real heartbeats deterministically, instead of depending on flaky embed media (the sandbox blocks `googlevideo`).
- Extended `tests/support/courses.ts` with `seedCourse`/`removeAllCourses` API helpers, and added a `PLstubStudy02` practice fixture to `StubYouTubeClient` (plus its unit test and `docs/api/catalog.md` row) so FLOW-3's monotonic, playlist-keyed progress stays isolated from the FLOW-2 fixture.
- Fixed a cross-spec race the suite exposed: the app is single-user, so parallel specs leaked courses into each other's list assertions. `playwright.config.ts` now runs serially (`fullyParallel: false`, `workers: 1`) and both flow specs clear all courses in `beforeEach`.
- Verification: full Playwright suite (8 tests) passes on two consecutive runs (the spec stays green when the practice playlist's progress is already complete, via a first-incomplete-lesson fallback). Backend `./gradlew build` passes (JaCoCo/spotless/checkstyle). 100 Vitest tests, oxlint, prettier, and `tsc` clean.
- Screenshot: `.agent/screenshots/TASK-11-1.png` (fixture course with per-lesson Complete badges and the `N/3 complete · %` summary).

### 2026-11-25 — TASK-10: Wire FLOW-3 (play → heartbeat → complete, no mocks)

- Verification slice: audited the FLOW-3 production path (`LessonPlayer`, `useHeartbeatTimer`, `features/progress/api.ts`, `CourseProgressPanel`, `CourseDetailPage`, `youtube.ts`) — no mocked player, fake heartbeat, or hard-coded progress remains; every `mock`/`fixture` reference lives only in Vitest files. No production code change was needed.
- agent-browser walk against the real stub backend with a browser-side `YT.Player` stub installed via `--init-script` (the sandbox blocks `googlevideo`, so media cannot advance on its own; production code is unchanged and nothing is committed). Starting from a cleaned progress row: selecting lesson 1 mounted the player, `play()` produced a `POST …/heartbeat` (`watchedSeconds:14`, 200) while progress stayed 0/3; seeking to 91 s and pausing flushed a second heartbeat (`watchedSeconds:91`) that crossed the 0.95 threshold and completed the lesson — the list badge flipped to Complete and the bar to 1/3 · 33% without a reload. Waiting 20 s more showed no further heartbeats, so pausing stops them.
- Reload persisted the state (UI 1/3 · 33%; `GET /api/courses/{c}/progress` returned `completedLessons:1`, lesson `COMPLETE`).
- States: an empty playlist course (`PLstubEmpty01`) showed "No lessons" and "This course has no lessons yet."; a lesson marked unavailable (simulating a re-sync removal) rendered as a non-playable row with "Unavailable — mark complete manually". Console clean (info/debug only), no page errors.
- Suites: 100 Vitest tests pass (97.75% statements), full Playwright suite (6 tests) passes, oxlint/prettier/`tsc` clean.
- Screenshots: `.agent/screenshots/TASK-10-1.png` (playing, heartbeat fired, 0/3), `TASK-10-2.png` (completed at threshold, 1/3 · 33%), `TASK-10-3.png` (after reload), `TASK-10-4.png` (empty playlist, "No lessons"), `TASK-10-5.png` (unavailable lesson state).

### 2026-11-25 — TASK-9: Embedded lesson player, heartbeats, and progress display

- Added `src/features/progress/`: the YouTube IFrame API loader (`youtube.ts`), `useHeartbeatTimer` (POST every 15 s while playing, once on pause/end, never while paused, stopped on lesson change/unmount), TanStack hooks (`useCourseProgress`, `useHeartbeat` invalidating the progress query), `LessonPlayer`, `CourseProgressPanel`, and shared types.
- Wired `CourseDetailPage` to a player/list grid: selecting an available lesson mounts the player for its `videoId`, the progress panel renders the bar (`null` when 0/0) plus all per-lesson badges, and heartbeats refresh the cached progress so completion updates the list and bar without a reload. Unavailable lessons render a non-playable row with the manual-mark placeholder (TASK-12), and the panel states progress is tracked only inside ulearn (ADR-0001).
- Added a semantic `<progress>` primitive at `src/components/ui/progress.tsx` (no new dependency) and a progress test fixture.
- Tests: mocked-player coverage for cadence/pause/cancel and the progress view. 100 Vitest tests pass (17 files); oxlint, prettier, and `tsc` are clean; the full Playwright suite (6 tests) passes against the stub backend.
- agent-browser smoke: opened `PLstubStudy01`, saw the player iframe mount, observed a `POST …/lessons/{l}/heartbeat` 200, console clean, progress reached 1/3 with the lesson marked Complete, then verified the state persisted across reload. The sandbox blocks `googlevideo`, so media cannot advance on its own; I injected a stub `YT.Player` namespace in the browser that embeds the real iframe and reports playing/`getCurrentTime`. Production code is unchanged and no mock is committed.
- Screenshot: `.agent/screenshots/TASK-9-1.png` (player mounted, 1/3 complete, per-lesson badges).

### 2026-11-24 — TASK-8: FLOW-2 e2e (add, non-playlist rejected, duplicate)

- Replaced `tests/flow-2-courses.spec.ts` with `tests/flow-2-add-course.spec.ts`: happy path asserts the empty state, adds `PLstubStudy01`, confirms the course in the list, opens the detail with three ordered lessons, and reloads both the list and detail to prove persistence. Serial mode keeps the shared fixture deterministic.
- Error paths: a `watch?v=` URL renders the inline "That isn't a YouTube playlist URL" and leaves the list empty; re-adding the fixture playlist renders "You already added this playlist" while the course stays in the list. Role/label selectors only, no fixed timeouts.
- Fixed an unrelated strict-mode collision in `tests/smoke.spec.ts` and `tests/flow-1-auth.spec.ts`: the "Courses" heading locator also matched "No courses yet"; both now use `exact: true`.
- Full Playwright suite (6 tests) passes; 75 Vitest tests pass; oxlint, prettier, and `tsc` are clean.
- Screenshots: `.agent/screenshots/TASK-8-1.png` (course detail after reload), `TASK-8-2.png` (non-playlist inline error), `TASK-8-3.png` (duplicate inline error).

### 2026-11-24 — TASK-7: Wire FLOW-2 (list → add → detail, no mocks)

- Verification slice: audited the FLOW-2 production path (`CourseListPage`, `AddCourseDialog`, `CourseDetailPage`, `api.ts`, `errors.ts`) for mocks, fixture arrays, or TODO stubs — none remain; every `mock`/`fixture` reference lives only in Vitest files.
- agent-browser walk against the real stub backend: signed in, saw the empty state, added `PLstubStudy01` by URL, watched the list update with the "Course added" toast, reloaded and confirmed persistence, then opened the detail with three ordered lessons. Console clean (info/debug only).
- Error states exercised: re-adding the same URL renders the inline "You already added this playlist" (409) and a `watch?v=` URL renders the inline "That isn't a YouTube playlist URL", both preserving the input.
- Full suites pass: 75 Vitest tests (98.3% statements), Playwright (4 specs), oxlint, prettier, and `tsc` all clean. No code changes were needed.
- Screenshots: `.agent/screenshots/TASK-7-1.png` (empty state) … `TASK-7-6.png` (non-playlist inline error).

### 2026-11-24 — TASK-6: Courses list, add-by-URL, and course detail

- Added a Spring `stub` profile: `StubYouTubeClient` serves fixture playlists (`PLstubStudy01`, `PLstubEmpty01`, `PLstubMissing1` → 422, `PLstubBusy01` → 503) and replaces the real client, so e2e and smoke runs are deterministic and quota-free. `SPRING_PROFILES_ACTIVE=stub npm run dev` boots the full stack; `application-stub.properties` supplies a dummy key. P-8 verified (`201` from a fixture URL) and P-4 re-verified (`/api/account` 200).
- Added the courses feature: typed TanStack Query hooks (`useCourses`, `useCourse`, `useAddCourse`), the list page with loading/empty/error states, the add dialog (react-hook-form + zod URL rule, inline 400/409/422 mapping, 503 toast with the input preserved), and the detail page with ordered lessons, durations, availability, last-synced metadata, and a 404 not-found state.
- Added `/courses` and `/courses/:id` under the auth guard, moved `App.test` onto a query provider, and added `src/test/providers.tsx`/`src/test/courses.ts` helpers.
- Added `tests/flow-2-courses.spec.ts` (happy path: add fixture playlist, open detail, console clean) with `tests/support/session.ts` and `tests/support/courses.ts` (fixture cleanup through the API).
- 75 Vitest tests pass (98.3% statements); Playwright suite (4 specs) passes against the stub backend; backend `./gradlew build` passes; oxlint, prettier, and `tsc` are clean.
- Screenshot: `.agent/screenshots/TASK-6-1.png` (course detail with three ordered stub lessons).

### 2026-11-24 — TASK-5: FLOW-1 e2e (happy path and wrong password)

- Added `tests/flow-1-auth.spec.ts`: guard redirect to `/login`, valid sign in landing on `/courses`, reload keeping the session, sign out returning to `/login` and re-blocking protected routes, plus the wrong-password inline alert with no navigation. Role/label selectors only, no fixed timeouts.
- Consolidated the old `tests/auth.spec.ts` into the flow spec and moved both specs (and the smoke spec) onto `tests/support/credentials.ts`, which reads `BOOTSTRAP_*` from the environment and fails loudly when unset — no hard-coded credentials.
- `tests/support/env.ts` loads the repo `.env` from `playwright.config.ts`, so `npm run test:e2e` works without exporting variables.
- Full Playwright suite (3 specs) passes; agent-browser walk confirmed clean console on sign-in, reload, sign out, and guard.
- Screenshots: `.agent/screenshots/TASK-5-1.png` (inline 401), `TASK-5-2.png` (signed in), `TASK-5-3.png` (after reload), `TASK-5-4.png` (signed out, protected route blocked).

### 2026-11-24 — TASK-4: Wire FLOW-1 end to end (no mocks)

- Verification slice: audited the FLOW-1 path (auth store, RequireAuth, LoginPage, AccountMenu, router) and found no mocked fetch, hard-coded identity, or TODO stub in production code; all `admin`/`change-me` references live only in tests.
- agent-browser walk against the real backend: `/plans` while signed out redirected to `/login` and, after signing in as the bootstrap user, restored `/plans` (intended path preserved); reload kept the session; sign out cleared `sessionStorage` and blocked protected routes. Console and page errors clean.
- Error states confirmed: wrong password shows inline "Invalid username or password"; an aborted `/api/account` request shows the toast "Couldn't sign in. Try again."
- Full frontend suite (48 Vitest, 98% statements), Playwright (auth + smoke), oxlint, prettier, and `tsc` all pass. No code changes were needed.
- Screenshots: `.agent/screenshots/TASK-4-1.png` … `TASK-4-6.png` (redirect, signed in at intended path, reload, sign out, 401 inline, network toast).

### 2026-11-24 — TASK-3: Sign in, guard, session persistence, sign out

- Extended the auth store with `signIn` (verifies `GET /api/account` with Basic), `restore`, and `signOut`; credentials live in sessionStorage only.
- Added `RequireAuth` around the app shell, preserving the intended path; added `LoginPage` with react-hook-form + zod, inline 401 error, network toast, and a pending spinner.
- Added the header account menu with the signed-in username and sign out.
- Enabled CORS for `/api/**` from `CORS_ALLOWED_ORIGINS` (default `http://localhost:5173`) so the SPA can call the separately hosted API.
- 48 Vitest tests pass (98% statements), backend `test`/Checkstyle/Spotless pass, frontend build passes, and Playwright auth + smoke specs pass.
- Screenshot: `.agent/screenshots/TASK-3-1.png` (signed in as bootstrap user).

### 2026-11-24 — TASK-2: Frontend foundation

- Added Tailwind v4 via `@tailwindcss/vite`; `src/index.css` maps the existing CSS variables to semantic theme tokens, so light/dark follow `prefers-color-scheme` with no new palette.
- Initialized shadcn/ui (`components.json`) and added Button, Input, Dialog, Card, Label, and the sonner Toaster under `src/components/ui`.
- Added `src/shared/api/client.ts` (typed get/post/put/patch/delete, Basic auth injection, problem+json to `ApiError`) and `src/shared/auth/store.ts` (sessionStorage-backed Basic credentials).
- Added the route shell (`src/app/router.tsx`), AppLayout nav, placeholder routes, 404 page, router error element, and a render error boundary; wrapped the app in QueryClientProvider and the Toaster in `main.tsx`.
- 31 Vitest tests pass with 97% statement coverage; lint, typecheck, build, and the Playwright smoke spec pass.
- Screenshot: `.agent/screenshots/TASK-2-1.png` (light), `.agent/screenshots/TASK-2-2.png` (dark).

### 2026-11-24 — TASK-1: Verify prerequisites and sandbox tooling

- Verified P-1 (YouTube Data API resolves a playlist with 200) and P-4 (`/api/account` with the bootstrap user returns 200).
- Confirmed runtime: Java 21, Node 22, Docker; started `db` and waited for healthy.
- Booted backend on `:8080` (`GET /health` 200) and frontend on `:5173`.
- Added `scripts/dev.sh` and root `npm run dev` to start Postgres, backend, and frontend together; pointed `playwright.config.ts` at `http://localhost:5173` and updated the harness prompt.
- Added `tests/smoke.spec.ts` (passes against the running stack); agent-browser console clean.
- Seeded `.agent/STRUCTURE.md` with the real top-level directories.
- Screenshot: `.agent/screenshots/TASK-1-1.png`