# Preferences API

Stores each signed-in user's app-wide preferences and returns them for the Settings page. Every
endpoint requires authentication (interim HTTP Basic; see `docs/api/accounts.md`) and acts only on the
authenticated owner — requests carry no user id (ADR-0008).

## Preference model

| Preference | Values | Default | Meaning |
| --- | --- | --- | --- |
| `theme` | `LIGHT`, `DARK`, `SYSTEM` | `LIGHT` | The app-wide colour theme. `SYSTEM` follows the operating system's `prefers-color-scheme`. |
| `defaultCourseVisibility` | `PRIVATE`, `SHARED` | `PRIVATE` | The visibility applied to a Course added without an explicit visibility. |

Preferences are stored per user. Until an owner saves, the API returns the defaults above without
creating a row; the first save inserts one.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/preferences` | Read the owner's preferences |
| `PUT` | `/api/preferences` | Replace the owner's preferences |

### `GET /api/preferences`

```http
GET /api/preferences HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
```

Response `200 OK`:

```json
{ "theme": "LIGHT", "defaultCourseVisibility": "PRIVATE" }
```

### `PUT /api/preferences`

Replaces both preferences and returns the saved values. Both fields are required.

```http
PUT /api/preferences HTTP/1.1
Authorization: Basic <base64(BOOTSTRAP_USERNAME:BOOTSTRAP_PASSWORD)>
Content-Type: application/json

{ "theme": "DARK", "defaultCourseVisibility": "SHARED" }
```

Response `200 OK`:

```json
{ "theme": "DARK", "defaultCourseVisibility": "SHARED" }
```

## Default course visibility

When a user adds a Course without an explicit `visibility`, the catalog applies the saved
`defaultCourseVisibility`. An explicit `visibility` on `POST /api/courses` always wins, and a user with
no saved preference gets `PRIVATE` (see `docs/api/catalog.md`).

## Theme application

The frontend applies the saved theme by setting `data-theme` (`light` or `dark`) on the document root
and re-resolves `SYSTEM` when the operating system's `prefers-color-scheme` changes.

## Errors

All errors use the standard `application/problem+json` shape.

| Status | When |
| --- | --- |
| `400 Bad Request` | Missing or invalid body (for example an unknown enum value) |
| `401 Unauthorized` | Missing or wrong credentials |

## Data model

| Table | Role |
| --- | --- |
| `user_preferences` | Per-user preferences: `user_id` (primary key, FK to `users`), `theme`, `default_course_visibility`, `updated_at` |

Both enum columns default to their documented values in the schema, and the service falls back to the
same defaults when no row exists.
