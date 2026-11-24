# PRD — ulearn: complete the planned and backlog capabilities

Status: draft · Owner: product · Last updated: 2026-11-24

## 1. Overview

`ulearn` turns YouTube playlists into structured, trackable, shareable study courses. The backend
already implements three capabilities — `accounts` (interim HTTP Basic), `catalog` (playlist
snapshots, YouTube resolution, course CRUD, re-sync), and `progress` (embedded-player heartbeats,
manual marks, course progress). The remaining planned/backlog scope from the active OpenSpec change
`add-youtube-study-service` is unbuilt: **goals & study plans**, **compilations**, and **sharing**. The
React frontend is a bare shell. Automated re-sync is backend-complete but has no UI.

This PRD specifies completing that scope and building the real frontend, as vertical slices that extend
the existing conventions (never contradict them).

## 2. Objectives and success criteria

Objectives:

- Deliver the three missing backend capabilities with owner-scoped REST APIs and full test coverage.
- Replace the frontend shell with the working product: auth, courses, embedded player + progress,
  plans, compilations, sharing, a public read-only view, and re-sync.

Success criteria (all verifiable yes/no):

- Every scenario in `openspec/changes/add-youtube-study-service/specs/{study-plans,course-compilations,sharing}/spec.md`
  is covered by at least one passing test.
- A signed-in user can complete FLOW-1…FLOW-8 in a browser against the running stack.
- Backend `./gradlew build` (JaCoCo ≥ 80% line, PIT ≥ 70%/80%, Checkstyle, Spotless, ArchUnit) passes.
- Frontend `npm test` (coverage ≥ 80%) and `npm run build` pass; `npm run lint` is clean.
- One Playwright spec per flow plus a full app walkthrough pass against the running stack.
- No secret appears in logs, responses, or tracked files.

## 3. Target audience and roles

- **Owner (signed-in user)** — the only role. Owns courses, progress, goals, plans, compilations, and
  share links. All data is scoped to this identity.
- **Anonymous visitor** — anyone holding a valid share token; may view shared course/compilation
  contents read-only, never progress, and cannot import or copy.

Interim single-user authentication (ADR-0008) means there is one bootstrap owner from `.env`. The
multi-user `user-accounts` spec is explicitly out of scope (see Backlog).

## 4. Tech stack and architecture

Follow the existing repository — do not restate or replace these choices:

- **Backend:** Java 21 + Spring Boot, Gradle, capability packages (`accounts`, `catalog`, `progress`,
  `plans`, `compilations`, `sharing`) with `api` / `internal` / `persistence` / `web` inside each.
  PostgreSQL + Spring Data JPA + Flyway. ArchUnit (`ArchitectureTest`) enforces boundaries — add the
  new capability names to it.
- **Frontend:** React 19 + TypeScript + Vite, TanStack Query for server state, `react-router-dom` v7,
  **Tailwind CSS + shadcn/ui** (new), plus the existing CSS tokens in `src/index.css`.
- **Testing:** backend Testcontainers via `BaseIntegrationTest`; frontend Vitest + Testing Library;
  e2e Playwright.
- **Delivery:** Docker Compose, GitHub Actions CI, single monorepo.

## 5. Conventions (canonical — single source)

- **API base:** `/api`. Public endpoints under `/api/public`.
- **Errors:** `application/problem+json` with `{ type, title, status, detail }`. Reuse
  `GlobalExceptionHandler`; add handlers per capability like `CatalogExceptionHandler`.
- **IDs:** UUID strings. **Timestamps:** ISO-8601 UTC.
- **Ownership:** derived from `CurrentUserProvider#currentUser()`; never a client-supplied id. A
  resource that is missing, soft-deleted, or owned by another identity returns `404`.
- **Enums:** fixed (e.g. `ProgressState`, `CourseVisibility`, `ResourceType`, `TargetType`).
- **Migrations:** Flyway `V{n}__name.sql`, additive.
- **Naming:** capability packages `com.ulearn.<capability>`; frontend features under
  `src/features/<feature>`, shared code under `src/shared/*`, shadcn components under
  `src/components/ui`.
- **Response shape:** DTOs in `api` packages; never return JPA entities from controllers.
- **Validation:** backend uses jakarta bean validation (`@Valid` + custom validators); frontend forms use
  react-hook-form + zod (standard with shadcn/ui), mapping server errors back to fields.
- **Capability coupling:** capabilities talk only through each other's `.api` packages (ArchUnit).
  `plans` and `compilations` read course progress through `progress.api.ProgressTracking#getCourseProgress`.
- **Pagination:** none — lists are small and owner-scoped; return arrays.

## 6. Key user flows

### FLOW-1: Sign in / sign out (interim Basic auth)

- **Actor / role:** anyone (single bootstrap owner)
- **Entry point:** any protected route → redirect to `/login`
- **Preconditions:** backend running; bootstrap owner seeded (P-4)

**Steps**
1. Unauthenticated user opens `/` → redirected to `/login` (`LoginPage`).
2. User enters username + password → `GET /api/account` with an HTTP Basic header.
3. `200` → credentials held in memory (and `sessionStorage` for reload) → redirect to `/`.
4. `401` → inline "Invalid username or password"; no request retried automatically.
5. "Sign out" clears credentials → redirect to `/login`.

**Success end state:** authenticated owner reaches the courses list; reload stays signed in.

**States**
- Empty: no credentials yet → form as-is.
- Loading: submit button spinner + disabled.
- Error — 401: inline message.
- Error — network: toast "Couldn't sign in. Try again."
- Edge: direct navigation to a protected route while signed out → redirected back after sign-in.

**Hands off to:** FLOW-2

```mermaid
flowchart LR
  A[/protected route/] -->|no creds| B[/login/]
  B -->|submit| C[GET /api/account]
  C -->|200| D[Store creds -> /courses]
  C -->|401| E[Inline error]
  C -->|network| F[Toast error]
  D -->|Sign out| B
```

### FLOW-2: Add a course by URL

- **Actor / role:** signed-in owner
- **Entry point:** `/courses` → "Add course"
- **Preconditions:** FLOW-1 done

**Steps**
1. User clicks "Add course" → dialog (`AddCourseDialog`) with a URL field.
2. User pastes a YouTube playlist URL → "Add" → `POST /api/courses`.
3. `201` → dialog closes, course appears at top of the list, toast "Course added".
4. User clicks the course → `/courses/:id` detail (FLOW-3).

**Success end state:** course persisted and visible after reload.

**States**
- Empty: "No courses yet" + "Add course" CTA.
- Loading: button spinner, disabled.
- Error — `400` non-playlist: inline "That isn't a YouTube playlist URL".
- Error — `409` duplicate: inline "You already added this playlist".
- Error — `422` unavailable: inline "This playlist is unavailable".
- Error — `503` quota: toast "YouTube is busy, try again later"; input preserved.

**Hands off to:** FLOW-3

```mermaid
flowchart LR
  A[/courses/] -->|Add course| B[AddCourseDialog]
  B -->|valid URL| C[POST /api/courses]
  C -->|201| D[List updated + toast]
  C -->|400/409/422| E[Inline error]
  C -->|503| F[Toast + keep input]
```

### FLOW-3: Study a lesson with automatic progress

- **Actor / role:** owner
- **Entry point:** `/courses/:id`, choose a lesson
- **Preconditions:** FLOW-2 done; lesson available

**Steps**
1. User opens a course → lessons listed with per-lesson state.
2. User clicks an available lesson → `LessonPlayer` embeds the YouTube IFrame Player.
3. The player posts a heartbeat every ~15s and on pause/end → `POST /api/courses/{c}/lessons/{l}/heartbeat`.
4. On reaching the completion threshold (default 0.95) the lesson becomes complete and course progress updates.
5. `GET /api/courses/{c}/progress` refreshes the lesson states and the progress bar.

**Success end state:** watched lesson recorded; course progress reflects it after reload.

**States**
- Empty: playlist with no lessons → "This course has no lessons".
- Unavailable lesson: not playable; shows "Unavailable — mark complete manually" (FLOW-4).
- Loading: player skeleton.
- Error — heartbeat: transient toast; retried on the next tick, never corrupts progress.
- Note: watching the same video on YouTube is not detected (ADR-0001) — UI states this.

**Hands off to:** FLOW-4

```mermaid
flowchart LR
  A[/courses/:id/] -->|click lesson| B[LessonPlayer]
  B -->|heartbeat| C[POST .../heartbeat]
  C -->|below threshold| B
  C -->|>= threshold| D[Lesson complete]
  D --> E[Course progress updated]
```

### FLOW-4: Adjust progress manually

- **Actor / role:** owner
- **Entry point:** lesson row actions on `/courses/:id`
- **Preconditions:** FLOW-3 reachable

**Steps**
1. User opens a lesson's actions → "Mark complete" / "Mark not complete", or "Clear manual".
2. `PUT /api/courses/{c}/lessons/{l}/progress` `{completed:true|false}` or `DELETE …/progress`.
3. Lesson state updates; a manual mark takes precedence over automatic tracking until cleared.
4. Course progress and completion recompute.

**Success end state:** manual state persisted and reflected in course progress after reload.

**States**
- Unavailable lesson: manual complete is the only option and counts toward progress (ADR-0004).
- Error — `404`: lesson not in course → toast.

**Hands off to:** FLOW-5

```mermaid
flowchart LR
  A[/courses/:id/] -->|Mark / Clear| B[PUT or DELETE .../progress]
  B -->|200| C[Lesson state updated]
  C --> D[Course progress recomputed]
  B -->|404| E[Toast error]
```

### FLOW-5: Set a goal and a study plan

- **Actor / role:** owner
- **Entry point:** `/courses/:id` → "Plan" tab
- **Preconditions:** FLOW-2 done

**Steps**
1. User sets a goal (target date or target percentage) → `PUT /api/courses/{c}/goal`; only one active goal (replace on set).
2. User creates a plan (target date + weekly commitment in **lessons per week**) → `POST /api/courses/{c}/plan`.
3. The plan reports derived required pace and an on-track / ahead / behind status (FLOW-5 status from progress).
4. User edits or deletes the plan → `PATCH`/`DELETE /api/courses/{c}/plan`.
5. `/plans` lists all owned plans.

**Success end state:** goal and plan persisted; status reflects current progress after reload.

**States**
- Validation: past target date, percentage outside 0–100, target date before plan start → inline errors.
- Empty: no goal/plan → CTA to add.
- Behind: shows the shortfall.
- Completed: plan target reached → "Complete".

**Hands off to:** FLOW-6

```mermaid
flowchart LR
  A[/courses/:id Plan/] -->|set goal| B[PUT .../goal]
  A -->|create plan| C[POST .../plan]
  C --> D[Derive pace + status]
  D -->|on track/ahead/behind| E[Plan panel]
  A -->|edit/delete| F[PATCH/DELETE .../plan]
```

### FLOW-6: Build a compilation

- **Actor / role:** owner
- **Entry point:** `/compilations` → "New compilation"
- **Preconditions:** FLOW-2 done (owns courses)

**Steps**
1. User creates a compilation with a title → `POST /api/compilations`.
2. User adds owned courses → `POST /api/compilations/{id}/courses`.
3. User reorders members → `PUT /api/compilations/{id}/courses/order`.
4. Detail shows weighted progress = completed lessons ÷ total lessons across members (null when no lessons).
5. User renames (`PATCH`) or deletes (`DELETE`); deleting never deletes member courses.

**Success end state:** compilation persisted with ordered members and correct weighted progress.

**States**
- Validation: missing title; adding a not-owned course; duplicate course → errors, compilation unchanged.
- Empty: no courses → progress `null`.

**Hands off to:** FLOW-7

```mermaid
flowchart LR
  A[/compilations/] -->|create| B[POST /api/compilations]
  B -->|add course| C[POST .../courses]
  C -->|reorder| D[PUT .../courses/order]
  D --> E[Weighted progress]
  B -->|not-owned/duplicate| F[Error, unchanged]
```

### FLOW-7: Share a course/compilation and view it publicly

- **Actor / role:** owner (create/revoke) + anonymous (view)
- **Entry point:** course/compilation → "Share"
- **Preconditions:** FLOW-2 or FLOW-6 done

**Steps**
1. User clicks "Share" → `POST /api/courses/{id}/shares` (or compilations) → returns a URL with a random token.
2. User copies the link; an anonymous visitor opens it → `GET /api/public/shares/{token}` (no auth).
3. The public page renders contents read-only: no progress, no import, no owner data.
4. User revokes → `DELETE /api/shares/{id}` → the link returns 404.
5. Setting a resource back to private revokes its links.

**Success end state:** share link works anonymously; revoked/private links 404.

**States**
- Invalid/revoked/unknown token → `404`, no contents.
- Not owner creating/revoking → denied.
- Default visibility private.

**Hands off to:** FLOW-2 (viewer can add their own course)

```mermaid
flowchart LR
  A[/course or compilation/] -->|Share| B[POST .../shares]
  B --> C[URL with token]
  C -->|anonymous| D[GET /api/public/shares/:token]
  D --> E[Read-only contents, no progress]
  B -->|revoke| F[DELETE /api/shares/:id]
  F --> G[Link 404]
```

### FLOW-8: Re-sync a course

- **Actor / role:** owner
- **Entry point:** course detail → "Re-sync"
- **Preconditions:** FLOW-2 done

**Steps**
1. User clicks "Re-sync" → `POST /api/courses/{id}/resync`.
2. New videos appear as lessons; removed videos are marked unavailable (metadata + YouTube link retained); existing progress is preserved.
3. The lesson list and course progress refresh to reflect the new lesson set.

**Success end state:** re-sync reflects source changes without losing progress.

**States**
- Loading: button spinner; list disabled while syncing.
- Quota/outage: `503`, retriable toast; no partial corruption.
- Error — `404`: course missing/foreign → toast.

**Hands off to:** FLOW-3

```mermaid
flowchart LR
  A[/courses/:id/] -->|Re-sync| B[POST .../resync]
  B --> C[Snapshot updated]
  C --> D[New/removed lessons]
  D --> E[List + progress refresh]
```

### App map

```mermaid
flowchart LR
  F1[FLOW-1 Sign in/out] --> F2[FLOW-2 Add course]
  F2 --> F3[FLOW-3 Study lesson]
  F3 --> F4[FLOW-4 Manual progress]
  F2 --> F5[FLOW-5 Goal & plan]
  F2 --> F6[FLOW-6 Compilation]
  F6 --> F7[FLOW-7 Share & public view]
  F2 --> F8[FLOW-8 Re-sync & refresh]
  F1 --> F7
  F3 --> F6
```

## 7. Core features

Each feature links to the flows it serves and carries verifiable acceptance criteria.

### F1 — Goals and study plans (backend + frontend) — FLOW-5

- One active goal per course: `PUT /api/courses/{courseId}/goal` creates or replaces; target is a date
  or a percentage; invalid targets (past date, percent outside 0–100) → `400`.
- Create a plan (target date + weekly commitment) and derive required pace from remaining lessons;
  target date before plan start → `400`.
- Report plan-vs-actual as on-track / ahead / behind (with shortfall) and completed.
- `GET /api/plans` lists only the owner's plans; update/delete recompute status.
- Frontend "Plan" tab renders goal/plan forms and status.

**Acceptance criteria:** every scenario in `study-plans/spec.md` passes; plan panel shows behind,
on-track, and completed states.

### F2 — Compilations (backend + frontend) — FLOW-6

- Create/rename/delete compilations with owner scoping; missing title → `400`.
- Add/remove/reorder members; not-owned or duplicate course → rejected, compilation unchanged.
- Weighted progress = completed ÷ total lessons across members; `null` when no lessons.
- Deleting a compilation never deletes member courses.

**Acceptance criteria:** every scenario in `course-compilations/spec.md` passes; weighted progress text
matches the API value.

### F3 — Sharing (backend + frontend + public view) — FLOW-7

- Create a share link for an owned course/compilation; token is cryptographically random
  (≥128 bits), returned once, stored only as a hash.
- `GET /api/public/shares/{token}` (anonymous) returns contents only: no progress, no import, no
  private owner data.
- Revoke stops access; private default; making a resource private revokes its links.
- Valid links serve current contents.

**Acceptance criteria:** every scenario in `sharing/spec.md` passes; a leaked DB row contains no usable
plaintext token.

### F4 — Re-sync a course (frontend) — FLOW-8

- Course detail exposes a "Re-sync" action calling `POST /api/courses/{id}/resync` (backend exists).
- New lessons appear; removed lessons become unavailable; progress is preserved; the lesson list and
  progress refresh after the call.

**Acceptance criteria:** re-syncing updates the lesson list without a full page reload; quota errors
surface as a retriable toast.

> Scheduled catalog jobs (weekly refresh, monthly cleanup) are **deferred to the Backlog** for this run.

### F5 — Frontend foundation, auth, courses, player, progress — FLOW-1…FLOW-4

- Tailwind + shadcn/ui wired to the existing tokens; router with protected routes; API client that
  injects Basic auth; a standard error/toast surface.
- Course list, add-by-URL dialog, course detail, re-sync action; embedded YouTube IFrame player with
  heartbeat + manual marks; per-course progress and completion; the in-player tracking limitation shown.

**Acceptance criteria:** the frontend section of §2 success criteria passes; unit tests cover auth,
add-course validation, heartbeat posting (mocked player), and manual-mark precedence.

### F6 — CI checks — §2 (build-and-delivery spec)

- CI continues to run build, tests, lint, `openspec validate`, and Docker build; the new backend and
  frontend work is covered by the existing jobs (extend them, don't add paid features).

## 8. Data model

New tables (Flyway). All ids UUID; timestamps UTC.

- `goals` — `id`, `course_id` (FK `courses`, unique), `target_type` (`DATE`|`PERCENT`),
  `target_date` (nullable), `target_percent` (nullable), `created_at`, `updated_at`.
- `study_plans` — `id`, `course_id` (FK `courses`, unique — one plan per course; creating a new one
  replaces the existing, mirroring goals), `target_date`, `weekly_commitment` (lessons/week),
  `start_date`, `created_at`, `updated_at`.
- `compilations` — `id`, `owner_id` (FK `users`), `title`, `visibility`
  (`PRIVATE`|`SHARED`, default `PRIVATE`), `created_at`, `updated_at`.
- `compilation_courses` — `compilation_id` (FK), `course_id` (FK), `position`; unique
  `(compilation_id, course_id)`.
- `shares` — `id`, `token_hash` (unique), `resource_type` (`COURSE`|`COMPILATION`), `resource_id`,
  `owner_id` (FK `users`), `created_at`, `revoked_at` (nullable).
- `shedlock` — `name` (PK), `lock_until`, `locked_at`, `locked_by`.

Reuse the existing `courses.visibility` column for course sharing state.

## 9. API design

New endpoints (all require auth except the public one; all owner-scoped):

Goals & plans

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/courses/{courseId}/goal` | Read the active goal |
| `PUT` | `/api/courses/{courseId}/goal` | Create/replace the goal |
| `DELETE` | `/api/courses/{courseId}/goal` | Clear the goal |
| `GET` | `/api/plans` | List the owner's plans |
| `POST` | `/api/courses/{courseId}/plan` | Create a plan |
| `GET` | `/api/courses/{courseId}/plan` | Read the plan with derived status |
| `PATCH` | `/api/courses/{courseId}/plan` | Update target date / weekly commitment |
| `DELETE` | `/api/courses/{courseId}/plan` | Delete the plan |

Compilations

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/compilations` | List owned compilations |
| `POST` | `/api/compilations` | Create |
| `GET` | `/api/compilations/{id}` | View with members + weighted progress |
| `PATCH` | `/api/compilations/{id}` | Rename / set visibility |
| `DELETE` | `/api/compilations/{id}` | Delete (members unaffected) |
| `POST` | `/api/compilations/{id}/courses` | Add a member |
| `DELETE` | `/api/compilations/{id}/courses/{courseId}` | Remove a member |
| `PUT` | `/api/compilations/{id}/courses/order` | Reorder members |

Sharing

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/courses/{id}/shares` | Create a course share link |
| `GET` | `/api/courses/{id}/shares` | List course shares |
| `POST` | `/api/compilations/{id}/shares` | Create a compilation share link |
| `GET` | `/api/compilations/{id}/shares` | List compilation shares |
| `DELETE` | `/api/shares/{id}` | Revoke a share |
| `GET` | `/api/public/shares/{token}` | Anonymous read-only view (no auth) |

Existing `PATCH /api/courses/{id}` gains an optional `visibility` field.

Errors use the standard problem shape; representative mappings: `400` validation, `401`
unauthenticated, `403` ownership on an already-loaded resource, `404` missing/foreign, `409` duplicate,
`422` unavailable playlist, `503` YouTube quota/outage.

## 10. UI design principles

- Use Tailwind + shadcn/ui components (`src/components/ui`) built on the existing CSS tokens; support
  light/dark via `prefers-color-scheme`.
- Consistent layout: top nav (courses, compilations, plans, account), main content, toast host.
- Every list has empty, loading, and error states; destructive actions confirm.
- Forms validate inline and preserve input on server error.
- No inline styles; class-based Tailwind only.
- Accessibility kept to sane defaults (semantic elements, labels, focus states, keyboard reachable) —
  no formal WCAG audit in scope.

## 11. Security, privacy, compliance

- Ownership always derived server-side; foreign/missing → `404`. Public share view never returns
  progress or owner data.
- Share tokens: ≥128-bit random, stored hashed, sent over HTTPS, excluded from logs.
- Credentials: Basic auth over TLS in production; never logged; `.env` stays gitignored. Interim model
  documented in `docs/api/accounts.md` (ADR-0008).
- YouTube API key stays server-side; never returned to clients.
- Scheduled jobs never log secrets or resource contents.

## 12. Prerequisites

See `.agent/prd/PREREQUISITES.md`. Key rows: P-1 `YOUTUBE_API_KEY` (provided), P-8 `stub` profile for
deterministic e2e. TASK-1 verifies all rows.

## 13. Milestones

- **M1 — Shell & auth.** Router, Tailwind/shadcn, API client, error surface, sign-in/out.
  *Exit:* a user signs in, lands on an empty courses list, and stays signed in after reload.
- **M2 — Courses & study.** Add/list/detail, embedded player, automatic + manual progress, re-sync.
  *Exit:* add a course, play a lesson to completion, see progress; mark an unavailable lesson complete.
- **M3 — Goals & plans.** Goal + plan CRUD and plan-vs-actual. *Exit:* set a plan and see behind,
  on-track, and completed states.
- **M4 — Compilations.** CRUD, members, ordering, weighted progress. *Exit:* build a compilation and
  see weighted progress; deleting it keeps courses.
- **M5 — Sharing.** Share creation/revocation, public read-only view. *Exit:* open a copy of a share
  link anonymously; revoke → 404.
- **M6 — Re-sync.** A re-sync action on course detail. *Exit:* re-sync updates lessons without losing
  progress.
- **M7 — Integration & CI.** Per-flow e2e + full walkthrough + a Playwright CI job. *Exit:* full
  Playwright suite passes against the stack.

## 14. Backlog / Deferred

- Full multi-user `user-accounts` (registration, login, sessions, profile); replaces interim Basic
  auth (ADR-0008). **Out of scope.**
- **Scheduled catalog jobs:** weekly snapshot refresh (3.8, ADR-0009) and monthly unreferenced-snapshot
  cleanup (3.9, ADR-0006), via Spring `@Scheduled` + ShedLock (P-7). Deferred; when built, cleanup must
  treat soft-deleted courses as references (retain) per ADR-0006. P-7 stays a planned row for when
  this lands.
- OAuth (Google) sign-in.
- Formal accessibility (WCAG AA) and performance budgets.
- Analytics / watch-history reconciliation.

## 15. Assumptions and dependencies

- The backend, catalog, and progress capabilities remain as built; this PRD only extends them.
- The Ralph harness dev-server expectation (`npm run dev` at root on `:8080`) is reconciled with the
  real topology in TASK-1: backend `:8080`, frontend `:5173` (or a single proxied origin for
  Playwright). TASK-1 records the chosen topology in `.agent/STRUCTURE.md`.
- Playwright e2e runs against the frontend + backend with the backend on the `stub` YouTube profile
  (P-8), so no live quota is consumed during automated runs.
- Coverage/quality gates in `docs/development.md` stay in force.
- New capabilities must be added to `ArchitectureTest` package rules.
