# Compilations API

A **Compilation** is an ordered bundle of the owner's Courses (FLOW-6). It groups Courses that are
studied together — for example "Full-stack Foundations" — and reports the owner's progress across the
bundle. A Compilation never copies or re-owns a Course: it references the same Course rows, so a Course
can belong to several Compilations at once.

Aggregate progress is **weighted by lessons**, not the mean of the member percentages (ADR-0007): a
larger Course counts proportionally. Sharing is expressed through a `visibility` flag, but a public
read-only view is not part of this change; a Compilation is `PRIVATE` until the owner marks it
`SHARED`, and sharing itself exposes only structure and no one's progress (ADR-0002).

All endpoints require authentication (interim HTTP Basic; see `docs/api/accounts.md`) and act only on
the authenticated owner's Compilations. Compilation-scoped paths let the capability validate ownership;
a Compilation that does not exist or belongs to another owner both return `404`. Membership writes
verify each Course through the catalog contract, so a foreign or missing Course is likewise a `404`
(`docs/api/catalog.md`).

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/compilations` | List the owner's Compilations, newest first |
| `POST` | `/api/compilations` | Create a Compilation |
| `GET` | `/api/compilations/{compilationId}` | View one Compilation with its ordered members and weighted progress |
| `PATCH` | `/api/compilations/{compilationId}` | Rename and/or change visibility |
| `DELETE` | `/api/compilations/{compilationId}` | Delete a Compilation |
| `POST` | `/api/compilations/{compilationId}/courses` | Append a member Course |
| `DELETE` | `/api/compilations/{compilationId}/courses/{courseId}` | Remove a member Course |
| `PUT` | `/api/compilations/{compilationId}/courses/order` | Reorder the members |

Every response that returns a Compilation uses the same shape: its metadata, its **ordered** members,
and the weighted progress across them.

```json
{
  "id": "e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee",
  "title": "Full-stack Foundations",
  "visibility": "PRIVATE",
  "createdAt": "2026-11-28T18:12:49.106Z",
  "updatedAt": "2026-11-28T18:12:49.107Z",
  "courses": [
    {
      "courseId": "af2baa6a-b225-47c5-9384-c3db69cb991e",
      "name": "Stub Deep-dive Playlist",
      "position": 0,
      "lessonCount": 5,
      "completedLessons": 1,
      "totalLessons": 5,
      "progressPercent": 20.0
    },
    {
      "courseId": "a405b70e-3cc3-4b10-a395-3bc1b00bac6c",
      "name": "Stub Study Playlist",
      "position": 1,
      "lessonCount": 3,
      "completedLessons": 2,
      "totalLessons": 3,
      "progressPercent": 66.66666666666667
    }
  ],
  "progress": {
    "progressPercent": 37.5,
    "completedLessons": 3,
    "totalLessons": 8
  }
}
```

Within each member, `lessonCount` is the Course's lesson count and `completedLessons`/`totalLessons`
are that Course's own progress counts (`docs/api/progress.md`); `progressPercent` is the member's own
Course percentage. The Compilation-level `progress` aggregates those counts, not the member
percentages.

### `POST /api/compilations`

Creates a Compilation owned by the current user. `title` is required and is trimmed; a missing or
blank title is rejected with `400`.

```http
POST /api/compilations HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
Content-Type: application/json

{ "title": "Full-stack Foundations" }
```

Response `201 Created`:

```json
{
  "id": "e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee",
  "title": "Full-stack Foundations",
  "visibility": "PRIVATE",
  "createdAt": "2026-11-28T18:12:49.106Z",
  "updatedAt": null,
  "courses": [],
  "progress": { "progressPercent": null, "completedLessons": 0, "totalLessons": 0 }
}
```

A new Compilation has no members, so its progress is undefined (`null`) rather than `0` or `100`.
`visibility` defaults to `PRIVATE` (ADR-0002). `updatedAt` is populated by the database on write, so it
is `null` in the create response and set on subsequent reads.

### `GET /api/compilations`

Lists the owner's Compilations, newest first, each with its ordered members and weighted progress.
Returns an array (possibly empty). Compilations owned by another user do not appear.

### `GET /api/compilations/{compilationId}`

Returns one owned Compilation with its ordered members and weighted progress (`200`), or `404` with
title `Compilation not found` when it does not exist or belongs to another owner.

### `PATCH /api/compilations/{compilationId}`

Renames and/or changes the visibility of a Compilation. Omitted or `null` fields are left unchanged, so
either field can be patched independently. `title` must be non-blank; `visibility` is `PRIVATE` or
`SHARED`.

```http
PATCH /api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee HTTP/1.1
Content-Type: application/json

{ "title": "Renamed Bundle", "visibility": "SHARED" }
```

Returns the updated Compilation (`200`, the shared shape shown above).

### `DELETE /api/compilations/{compilationId}`

Deletes the Compilation. Returns `204 No Content`. Only the Compilation and its membership rows are
removed — the **member Courses are never deleted** (ADR-0002), so they remain in the owner's library
and in any other Compilation that references them.

### `POST /api/compilations/{compilationId}/courses`

Appends an owned Course as the last member. The Course must exist and be owned by the caller; the
request carries no user id (ADR-0008). Returns the updated Compilation (`200`).

```http
POST /api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee/courses HTTP/1.1
Content-Type: application/json

{ "courseId": "af2baa6a-b225-47c5-9384-c3db69cb991e" }
```

`courseId` is required (bean validation). A Course already in the Compilation is rejected with `409`
title `Duplicate course`, and a missing or foreign Course with `404` title `Course not found`; in both
cases the Compilation is unchanged.

### `DELETE /api/compilations/{compilationId}/courses/{courseId}`

Removes a member Course. Returns the updated Compilation (`200`) with the remaining members renumbered
so `position` stays contiguous from `0`. Removing a Course that is not a member is rejected with `400`
title `Invalid compilation request`. As with deletion of the whole Compilation, the Course itself is
untouched.

### `PUT /api/compilations/{compilationId}/courses/order`

Reorders the members. The body must list **every current member exactly once**; a missing member, a
duplicate, or an unknown Course is rejected with `400` title `Invalid compilation request`.

```http
PUT /api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee/courses/order HTTP/1.1
Content-Type: application/json

{ "courseIds": ["af2baa6a-b225-47c5-9384-c3db69cb991e", "a405b70e-3cc3-4b10-a395-3bc1b00bac6c"] }
```

Returns the updated Compilation (`200`) with `position` reflecting the new order.

## Membership rules

- **Owned only** — a member Course must be an active Course owned by the caller. A missing, soft-deleted,
  or foreign Course is a `404` (`Course not found`).
- **No duplicates** — a Course appears at most once per Compilation; adding it again is a `409`.
- **Ordered** — members carry a `position` starting at `0` and contiguous. Appending puts a Course last;
  removing renumbers the remainder; reordering must supply the full member set exactly once.
- **No copies** — a Course can belong to many Compilations, and deleting a Compilation never deletes a
  Course.

## Weighted progress

Progress is computed on read from each member's current Course progress and is never stored, so a
re-sync or a manual mark updates it immediately. The aggregate is:

- **`totalLessons`** — the sum of `totalLessons` across all member Courses (available and unavailable
  lessons alike).
- **`completedLessons`** — the sum of `completedLessons` across all member Courses.
- **`progressPercent`** — `completedLessons / totalLessons × 100`. It is `null` when `totalLessons` is
  `0` — an empty Compilation, or every member's playlist is empty — because progress is undefined, not
  `100` (ADR-0007).

Because it sums lesson counts, a larger Course weighs more than a smaller one: it is not the average of
the member percentages.

### Worked example

A Compilation with two members: a **5-lesson** Course with **1** lesson complete, and a **3-lesson**
Course with **2** lessons complete. The aggregate is `(1 + 2) / (5 + 3) = 3 / 8 = 37.5%`. The mean of
the member percentages (`20%` and `66.67%`) would be about `43%` — the weighted figure is lower because
the less-complete Course is the larger one.

```json
{
  "courses": [
    { "courseId": "af2baa6a-…", "position": 0, "completedLessons": 1, "totalLessons": 5, "progressPercent": 20.0 },
    { "courseId": "a405b70e-…", "position": 1, "completedLessons": 2, "totalLessons": 3, "progressPercent": 66.66666666666667 }
  ],
  "progress": { "progressPercent": 37.5, "completedLessons": 3, "totalLessons": 8 }
}
```

Removing the 3-lesson member leaves `progress` as `1 / 5 = 20%`; removing the last lesson-bearing
member returns it to `null`.

## Errors

Errors use the standard `application/problem+json` envelope defined by the PRD conventions
(`.agent/prd/PRD.md` → Conventions). The running backend emits `title`, `status`, `detail`, and the
request `instance`; `type` defaults to `about:blank` and is omitted from the wire.

| Status | When |
| --- | --- |
| `400 Bad Request` | A missing or blank `title`; a reorder that does not list every member exactly once; or removing a Course that is not a member (title `Invalid compilation request`). A missing required body field caught by bean validation uses title `Validation failed` |
| `401 Unauthorized` | Missing or wrong credentials |
| `404 Not Found` | The Compilation does not exist or belongs to another owner (`Compilation not found`); or a member Course does not exist or belongs to another owner (`Course not found`) |
| `409 Conflict` | The Course is already a member of the Compilation (`Duplicate course`) |

```json
{ "detail": "This course is already in the compilation", "instance": "/api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee/courses", "status": 409, "title": "Duplicate course" }
```

A missing required field is rejected by jakarta bean validation before the request reaches the
service, so it uses the global envelope and lists the offending fields:

```json
{ "detail": "Request validation failed", "instance": "/api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee/courses", "status": 400, "title": "Validation failed", "errors": ["courseId: courseId is required"] }
```

## Data model

| Table | Role |
| --- | --- |
| `compilations` | One row per Compilation: `owner_id` (FK to `users`), `title`, `visibility` (`PRIVATE`/`SHARED`, default `PRIVATE`), timestamps |
| `compilation_courses` | Ordered membership: composite primary key `(compilation_id, course_id)`, `position`; FKs to `compilations` and `courses` |

The composite primary key on `compilation_courses` enforces the no-duplicate rule in the database.
Both foreign keys cascade on delete: deleting a Compilation removes only its membership rows (the
`courses` rows are untouched), and hard-deleting a Course removes its membership rows
(`docs/api/catalog.md`). Weighted progress is never stored — it is recomputed on every read from the
members' Course progress.
