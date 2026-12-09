# Sharing API

A **share link** exposes the read-only contents of one owner's Course or Compilation to anyone who
has the link — no account, no session. It is deliberately narrow: a link exposes structure only (the
Lessons, their order and titles, and a course's playlist title), never anyone's progress, never the
owner's data, and it grants no import or copy capability (ADR-0002). To study a shared item, a
visitor adds the source playlist themselves.

Every share targets exactly one resource of type `COURSE` or `COMPILATION`. Management is
authenticated (interim HTTP Basic; see `docs/api/accounts.md`) and scoped to the owner; resolution
is the only unauthenticated endpoint besides health. Sharing a resource also flips its `visibility`
to `SHARED`, and taking it private again revokes every link.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/courses/{courseId}/shares` | owner | Create a share link for an owned Course |
| `GET` | `/api/courses/{courseId}/shares` | owner | List the active links for an owned Course |
| `POST` | `/api/compilations/{compilationId}/shares` | owner | Create a share link for an owned Compilation |
| `GET` | `/api/compilations/{compilationId}/shares` | owner | List the active links for an owned Compilation |
| `DELETE` | `/api/shares/{shareId}` | owner | Revoke a link |
| `GET` | `/api/public/shares/{link}` | none | Resolve a link anonymously to read-only contents |

Every management response that returns a link uses the same shape:

```json
{
  "id": "b1f2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "resourceType": "COURSE",
  "resourceId": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60",
  "url": "/s/<43-char-token>",
  "slug": null,
  "createdAt": "2026-11-29T09:00:00.000Z"
}
```

`url` is the user-facing link the owner copies — the frontend serves the path `/s/<link>`, which
resolves through `GET /api/public/shares/{link}`. By default it is a relative `/s/<link>` path; setting
`SHARING_URL_BASE` makes it absolute (`docs/development.md` → Configuration). `slug` is the owner-chosen
alias, or `null` for a generated link.

### `POST /api/courses/{courseId}/shares`

Creates a link for an owned Course and marks the Course `SHARED`. The body is optional.

```http
POST /api/courses/3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60/shares HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
Content-Type: application/json

{}
```

With no body (or a blank/absent `link`), a random token is generated. Response `201 Created`:

```json
{
  "id": "b1f2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "resourceType": "COURSE",
  "resourceId": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60",
  "url": "/s/<43-char-token>",
  "slug": null,
  "createdAt": "2026-11-29T09:00:00.000Z"
}
```

A Course that does not exist or belongs to another owner returns `404` (`Course not found`) and no
link is created.

### `POST /api/compilations/{compilationId}/shares`

Creates a link for an owned Compilation and marks it `SHARED`. Same request/response shape as a
Course link; pass an optional `link` to choose an alias instead of a generated token (ADR-0010):

```http
POST /api/compilations/e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee/shares HTTP/1.1
Content-Type: application/json

{ "link": "my-study-plan" }
```

Response `201 Created`:

```json
{
  "id": "c2e3f4a5-6b7c-4d8e-9f0a-1b2c3d4e5f60",
  "resourceType": "COMPILATION",
  "resourceId": "e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee",
  "url": "/s/my-study-plan",
  "slug": "my-study-plan",
  "createdAt": "2026-11-29T09:05:00.000Z"
}
```

An alias that is malformed is rejected with `400` (`Invalid share link`); one already taken by an
active link is rejected with `409` (`Share link taken`).

### `GET /api/courses/{courseId}/shares` · `GET /api/compilations/{compilationId}/shares`

Lists the **active** links for an owned resource, newest first. Returns an array (possibly empty).
Because a generated token is never stored in plaintext, a generated link's `url` is `null` in a
listing; an aliased link's `url` is reconstructed from its `slug`. Revoked links are omitted.

```json
[
  {
    "id": "c2e3f4a5-6b7c-4d8e-9f0a-1b2c3d4e5f60",
    "resourceType": "COMPILATION",
    "resourceId": "e5d0d8ca-db0a-4a3e-a39c-c3c83224e3ee",
    "url": "/s/my-study-plan",
    "slug": "my-study-plan",
    "createdAt": "2026-11-29T09:05:00.000Z"
  }
]
```

A resource that does not exist or belongs to another owner returns `404`.

### `DELETE /api/shares/{shareId}`

Revokes a link. Returns `204 No Content`; the link stops resolving immediately. Revoking a share that
is unknown, owned by someone else, or already revoked returns `404` (`Share not found`).

### `GET /api/public/shares/{link}`

Resolves an alias or a generated token anonymously. This is the only unauthenticated endpoint
besides health, and it is the same path the frontend's `/s/<link>` page calls.

Exactly one of `course` or `compilation` is populated, matching `resourceType`. A shared Course:

```http
GET /api/public/shares/my-study-plan HTTP/1.1
```

```json
{
  "resourceType": "COURSE",
  "course": {
    "name": "Advanced Kotlin",
    "playlistTitle": "Advanced Kotlin",
    "lessons": [
      { "position": 0, "title": "First lesson", "durationSeconds": 90, "available": true, "youtubeUrl": "https://www.youtube.com/watch?v=vid1" },
      { "position": 1, "title": "Second lesson", "durationSeconds": 120, "available": false, "youtubeUrl": "https://www.youtube.com/watch?v=vid2" }
    ]
  },
  "compilation": null
}
```

A shared Compilation carries its title and ordered member Courses, each with its lessons:

```json
{
  "resourceType": "COMPILATION",
  "course": null,
  "compilation": {
    "title": "Full-stack Foundations",
    "courses": [
      {
        "name": "Stub Deep-dive Playlist",
        "position": 0,
        "lessonCount": 5,
        "lessons": [
          { "position": 0, "title": "First lesson", "durationSeconds": 90, "available": true, "youtubeUrl": "https://www.youtube.com/watch?v=vid1" }
        ]
      }
    ]
  }
}
```

A lesson in a public view carries **metadata only** — `position`, `title`, `durationSeconds`,
`available`, `youtubeUrl`. There are no lesson ids, no course ids, no owner id, and no progress
fields. An unknown, revoked, or private link returns `404` (`Share not found`); a probe cannot tell
those cases apart.

## Token and alias model

- **Generated tokens are unguessable.** A token is 256 bits from `SecureRandom`, base64url-encoded
  without padding to 43 characters. Only its SHA-256 hex hash is persisted, so a leaked database row
  cannot open its link. The plaintext token is returned **once**, at creation, and is never stored or
  recoverable — which is why a generated link has no `url` when listed.
- **Aliases are guessable by design** (ADR-0010). An owner may choose a readable `slug`; because it
  must resolve directly it is stored in plaintext. An alias is case-insensitively unique among active
  links, 3–32 characters of `[A-Za-z0-9_-]`, and may not be a reserved path word (`api`, `health`,
  `info`, `error`, `login`, `logout`, `new`, `s`). It is set only at creation and cannot be changed.
  The 32-character ceiling stays below a 43-character token so an alias can never shadow one.
- **Resolution** looks up an alias (case-insensitively) first, then falls back to matching the token
  hash, so both kinds share one public endpoint.

## Visibility semantics

- A Course and a Compilation default to `PRIVATE` (`docs/api/compilations.md`).
- Creating any share for a resource sets it to `SHARED`. Sharing does not require it to be shared
  first.
- Setting a resource back to `PRIVATE` (`PATCH /api/courses/{id}` or
  `PATCH /api/compilations/{id}`) **revokes every active link** for it. Switching back to `SHARED`
  does not revive them — new links must be created. This is why a private resource always serves
  `404`, even to a link that was valid before.
- The public view always reflects the resource's **current** contents: a rename or a re-sync is
  visible on the next anonymous read.

## Errors

Errors use the standard `application/problem+json` envelope defined by the PRD conventions
(`.agent/prd/PRD.md` → Conventions). The running backend emits `title`, `status`, and `detail`;
`type` defaults to `about:blank` and is omitted from the wire.

| Status | When |
| --- | --- |
| `400 Bad Request` | A malformed alias (title `Invalid share link`) |
| `401 Unauthorized` | Missing or wrong credentials on a management endpoint |
| `404 Not Found` | An unknown, revoked, or private link (`Share not found`); a share id that is unknown, foreign, or already revoked; or a Course/Compilation being shared that is missing or owned by another user (`Course not found` / `Compilation not found`) |
| `409 Conflict` | The alias is already taken by an active link (`Share link taken`) |

```json
{ "detail": "That share link is already taken", "status": 409, "title": "Share link taken" }
```

## Data model

| Table | Role |
| --- | --- |
| `shares` | One row per link: `id`, `token_hash` (unique, SHA-256 hex), `slug` (nullable), `resource_type` (`COURSE`/`COMPILATION`), `resource_id`, `owner_id` (FK to `users`), `created_at`, `revoked_at` |

`revoked_at` is `null` while a link is active and stamped when it is revoked. `token_hash` is always
populated, so the hash-only invariant holds even for aliased links. `slug` has a case-insensitive
unique index over active rows (`lower(slug) WHERE slug IS NOT NULL AND revoked_at IS NULL`), so a
taken alias is rejected by the database as well as the service. `resource_id` is intentionally not a
foreign key: it points at either `courses` or `compilations`, disambiguated by `resource_type`
(indexed together). Deleting a Course or Compilation does not delete its links, but a link to a
deleted resource no longer resolves.
