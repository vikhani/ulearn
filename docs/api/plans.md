# Plans API

Lets the owner attach a **Goal** and a **Study Plan** to a Course and see whether their actual
progress is keeping pace with the plan (FLOW-5). The two are distinct (ADR-0003): a Goal states a
desired outcome (a target date or a completion percentage), while a Study Plan adds a schedule (a
target date and a weekly commitment) from which a **required pace** and an **on-track status** are
derived.

A Course has at most **one Goal and one Study Plan**; setting either replaces the existing one. A
Study Plan's status is computed on read from the progress capability — it is never stored
(`progress.api.ProgressTracking#getCourseProgress`, `docs/api/progress.md`).

All endpoints require authentication (interim HTTP Basic; see `docs/api/accounts.md`) and act only on
the authenticated owner's Courses. Paths are Course-scoped so the plans capability can validate that
the Course belongs to the owner; a Course that does not exist, is soft-deleted, or belongs to another
owner returns `404` (`docs/api/catalog.md`).

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/courses/{courseId}/goal` | Read the Course's active Goal |
| `PUT` | `/api/courses/{courseId}/goal` | Create or replace the Course's Goal |
| `DELETE` | `/api/courses/{courseId}/goal` | Clear the Course's Goal |
| `GET` | `/api/plans` | List the owner's Study Plans across their Courses |
| `GET` | `/api/courses/{courseId}/plan` | Read the Course's Study Plan with its derived status |
| `POST` | `/api/courses/{courseId}/plan` | Create or replace the Course's Study Plan |
| `PATCH` | `/api/courses/{courseId}/plan` | Update the Study Plan's target date or weekly commitment |
| `DELETE` | `/api/courses/{courseId}/plan` | Delete the Study Plan |

### `PUT /api/courses/{courseId}/goal`

Creates the Course's Goal, or replaces it if one already exists. `targetType` selects how the target
is expressed and must match the field that carries it: `DATE` uses `targetDate`, `PERCENT` uses
`targetPercent`. Exactly one target is stored — the other field is `null` in the response.

```http
PUT /api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/goal HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
Content-Type: application/json

{ "targetType": "DATE", "targetDate": "2030-01-01" }
```

Response `200 OK`:

```json
{
  "id": "0d0fe5bd-9b0b-4b22-a6e6-5a92b4f14ad4",
  "courseId": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60",
  "targetType": "DATE",
  "targetDate": "2030-01-01",
  "targetPercent": null,
  "createdAt": "2026-11-28T17:41:32.012Z",
  "updatedAt": "2026-11-28T17:41:32.013Z"
}
```

A percentage goal uses `{ "targetType": "PERCENT", "targetPercent": 80 }` and returns
`targetDate: null`. `targetType` is required. A `DATE` goal requires a `targetDate` that is not in the
past; a `PERCENT` goal requires a `targetPercent` between `0` and `100`. Invalid targets are rejected
with `400` (see Errors) and leave any existing Goal unchanged.

### `GET /api/courses/{courseId}/goal`

Returns the Course's active Goal (`200`, the Goal object shown for `PUT`), or `404` with title
`Goal not found` when none is set. The frontend maps that `404` to an empty form rather than an
error.

### `DELETE /api/courses/{courseId}/goal`

Clears the Course's Goal. Returns `204 No Content` and is idempotent — clearing a Course with no Goal
still returns `204`.

### `POST /api/courses/{courseId}/plan`

Creates the Course's Study Plan, or replaces it if one already exists (the plan's `startDate` is
reset to today). The **required pace** is derived, not supplied.

```http
POST /api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/plan HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
Content-Type: application/json

{ "targetDate": "2030-01-01", "weeklyCommitment": 2 }
```

Response `201 Created`:

```json
{
  "id": "c852157b-dd9e-4fe1-a6e0-a0efc1845ce7",
  "courseId": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60",
  "targetDate": "2030-01-01",
  "weeklyCommitment": 2,
  "startDate": "2026-11-28",
  "createdAt": "2026-11-28T17:41:39.228Z",
  "updatedAt": null,
  "status": {
    "status": "ON_TRACK",
    "requiredPacePerWeek": 0.018584070796460177,
    "expectedLessons": 0.0,
    "completedLessons": 0,
    "totalLessons": 3,
    "shortfallLessons": 0,
    "daysRemaining": 1130
  }
}
```

The `updatedAt` field is populated by the database on write, so it is `null` in the create response
and set on subsequent reads.

`targetDate` and `weeklyCommitment` are required. `targetDate` must be after the plan's `startDate`
(today) and `weeklyCommitment` must be at least `1` lesson per week.

### `PATCH /api/courses/{courseId}/plan`

Updates an existing Study Plan; omitted or `null` fields are left unchanged. The combined result is
re-validated, so a patch can be rejected for a target date that is no longer after the start.

```http
PATCH /api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/plan HTTP/1.1
Content-Type: application/json

{ "weeklyCommitment": 4 }
```

Returns the updated Study Plan (`200`, the Plan object shown for `POST`) with its recomputed status.
Returns `404` with title `Plan not found` when the Course has no Study Plan.

### `GET /api/courses/{courseId}/plan`

Returns the Course's Study Plan with its derived status (`200`, the Plan object shown for `POST`), or
`404` with title `Plan not found` when none is set.

### `GET /api/plans`

Lists the owner's Study Plans across all their active Courses, each with its derived status. Returns
an array (possibly empty) — a Course without a plan simply does not appear.

```json
[
  {
    "id": "c852157b-dd9e-4fe1-a6e0-a0efc1845ce7",
    "courseId": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60",
    "targetDate": "2026-12-05",
    "weeklyCommitment": 4,
    "startDate": "2026-11-14",
    "createdAt": "2026-11-28T17:41:39.228Z",
    "updatedAt": "2026-11-28T17:41:39.238Z",
    "status": {
      "status": "BEHIND",
      "requiredPacePerWeek": 2.0,
      "expectedLessons": 2.0,
      "completedLessons": 1,
      "totalLessons": 3,
      "shortfallLessons": 1,
      "daysRemaining": 7
    }
  }
]
```

### `DELETE /api/courses/{courseId}/plan`

Deletes the Course's Study Plan. Returns `204 No Content` and is idempotent; the plan no longer
appears in `/api/plans` and no longer reports a status.

## Derived pace and status

A Study Plan measures the Course's **current** progress against the fraction of the plan's window that
has elapsed. It uses the Course's total lesson count from the progress capability
(`docs/api/progress.md`), so a re-sync that adds a lesson changes the numbers.

- **Window** — from `startDate` (the day the plan was created) to `targetDate`.
- **`daysRemaining`** — days from today to `targetDate`; it goes negative once the target passes.
- **`expectedLessons`** — the share of the plan's window that has elapsed, applied to the Course's
  total lessons, rounded to two decimals:
  `expectedLessons = round2(clamp(elapsedDays / totalDays, 0..1) × totalLessons)`.
- **`requiredPacePerWeek`** — the pace still needed to finish the remaining lessons by the target:
  `remainingLessons / weeksRemaining`, where `weeksRemaining = max(daysRemaining, 0) / 7`. It is `0`
  when there are no remaining lessons, and equals `remainingLessons` when the target has passed.
- **`status`** — derived from actual versus expected:

  | Status | Condition |
  | --- | --- |
  | `COMPLETED` | there is at least one lesson and `completedLessons ≥ totalLessons` |
  | `AHEAD` | not complete, and `completedLessons` is strictly greater than `expectedLessons` |
  | `ON_TRACK` | not complete, and `completedLessons` meets `expectedLessons` (within rounding) |
  | `BEHIND` | not complete, and `completedLessons` is below `expectedLessons` |

- **`shortfallLessons`** — how many lessons behind schedule the plan is, `ceil(expectedLessons −
  completedLessons)`; it is `0` unless the status is `BEHIND`.

### Worked example

A Course with **3 lessons** and a plan created on **2026-11-14** targeting **2026-12-05** (a 21-day
window). On **2026-11-28**, 14 of 21 days have elapsed (two thirds), so `expectedLessons` is
`2.0` and `daysRemaining` is `7`. Marking lessons complete through
`PUT /api/courses/{courseId}/lessons/{lessonId}/progress` moves the derived status:

| `completedLessons` | `expectedLessons` | `status` | `shortfallLessons` | `requiredPacePerWeek` |
| --- | --- | --- | --- | --- |
| 0 | 2.0 | `BEHIND` | 2 | 3.0 |
| 1 | 2.0 | `BEHIND` | 1 | 2.0 |
| 2 | 2.0 | `ON_TRACK` | 0 | 1.0 |
| 3 | 2.0 | `COMPLETED` | 0 | 0.0 |

At 1 of 3 lessons complete the response is:

```json
{
  "status": {
    "status": "BEHIND",
    "requiredPacePerWeek": 2.0,
    "expectedLessons": 2.0,
    "completedLessons": 1,
    "totalLessons": 3,
    "shortfallLessons": 1,
    "daysRemaining": 7
  }
}
```

A freshly created plan always starts its window today, so its `expectedLessons` is `0` and it can
only report `ON_TRACK`, `AHEAD`, or `COMPLETED` on day one — never `BEHIND`.

## Errors

Errors use the standard `application/problem+json` envelope defined by the PRD conventions
(`.agent/prd/PRD.md` → Conventions). The running backend emits `title`, `status`, `detail`, and the
request `instance`; `type` defaults to `about:blank` and is omitted from the wire.

| Status | When |
| --- | --- |
| `400 Bad Request` | An invalid goal or plan target: a past goal date, a percentage outside `0`–`100`, a plan target date not after the start, or a weekly commitment below `1` (title `Invalid plan request`); or a missing required body field caught by bean validation (title `Validation failed`) |
| `401 Unauthorized` | Missing or wrong credentials |
| `404 Not Found` | The Course does not exist, is soft-deleted, or belongs to another owner (`Course not found`); or the Course has no Goal (`Goal not found`) or no Study Plan (`Plan not found`) |

```json
{ "detail": "The target date must be after the plan start", "instance": "/api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/plan", "status": 400, "title": "Invalid plan request" }
```

A missing required field is rejected by jakarta bean validation before the request reaches the
service, so it uses the global envelope and lists the offending fields:

```json
{ "detail": "Request validation failed", "instance": "/api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/plan", "status": 400, "title": "Validation failed", "errors": ["targetDate: targetDate is required"] }
```

## Data model

| Table | Role |
| --- | --- |
| `goals` | One active Goal per Course: `course_id` (FK to `courses`), `target_type`, `target_date`, `target_percent`, timestamps (unique per `course_id`) |
| `study_plans` | One Study Plan per Course: `course_id` (FK to `courses`), `target_date`, `weekly_commitment`, `start_date`, timestamps (unique per `course_id`) |

Both tables have a unique constraint on `course_id`, enforcing the one-per-Course rule in the
database; deleting a Course cascades to its Goal and Study Plan (`docs/api/catalog.md`). The derived
status is never stored — it is recomputed on every read from the plan's schedule and the Course's
progress.
