# Accounts API

Authentication for ulearn. The first version is **staged**: it uses HTTP Basic against a single
bootstrap user whose credentials come from the environment. The multi-user `user-accounts` spec
(registration, login, sessions, profile) is the target and is implemented in a follow-up change
(ADR-0008). The interim Basic-auth path is **replaced**, not extended.

## Interim model (current)

- One identity: the bootstrap user from `BOOTSTRAP_USERNAME` / `BOOTSTRAP_PASSWORD` (see
  `docs/development.md` → Configuration).
- Credentials are read from environment configuration at startup. The app fails fast with a clear
  message when `BOOTSTRAP_USERNAME` or `BOOTSTRAP_PASSWORD` is absent, and the password is never
  logged or committed.
- On startup the bootstrap account is **seeded once** into the database (see Storage): the `users`
  row and its credential are created only when absent. The configured password is the initial
  password, not a value that is re-asserted on boot (ADR-0011).
- Every request except the health endpoints requires authentication. All study data is scoped to this
  authenticated owner.

## Storage

The `users` and `credentials` tables back identity so user-owned data (Courses, progress, plans,
compilations, shares) can reference a real user row (`user-accounts` spec; `design.md` data model):

- `users` — `id` (UUID), `username` (unique), `display_name`, `created_at`.
- `credentials` — `user_id` (FK to `users`), `password_hash` (BCrypt), `updated_at`.

The bootstrap user is seeded from environment config: the user row and credential are created only if
absent, and an existing credential hash is never overwritten. Authentication loads the stored hash
through `AccountUserDetailsService`. A `courses.owner_id`-style FK to `users` keeps per-user data
tied to a real identity, so the multi-user swap does not have to migrate owner columns.

## Endpoints

### `GET /api/account`

Returns the currently authenticated identity.

Request:

```http
GET /api/account HTTP/1.1
Authorization: Basic <base64(username:password)>
```

Response `200 OK`:

```json
{ "id": "3f0c2b1a-9d4e-4c8b-8f2a-1b2c3d4e5f60", "username": "admin", "displayName": "Alice" }
```

### `PATCH /api/account`

Updates the authenticated user's profile. The display name is trimmed, may be cleared with `null` or
an empty value, and is limited to 100 characters.

Request:

```http
PATCH /api/account HTTP/1.1
Authorization: Basic <base64(username:password)>
Content-Type: application/json

{ "displayName": "Alice" }
```

Response `200 OK`: the updated account profile (same shape as `GET /api/account`).

### `PUT /api/account/password`

Changes the authenticated user's password after confirming the current one. The new password must be
at least 8 characters and different from the current password. A wrong current password is rejected
with `400 Bad Request` and a generic message that does not reveal which field failed; a new password
that misses the policy is rejected with `400 Bad Request` and a message naming the unmet rule. In
every failure the existing password stays unchanged.

Request:

```http
PUT /api/account/password HTTP/1.1
Authorization: Basic <base64(username:password)>
Content-Type: application/json

{ "currentPassword": "current", "newPassword": "new-password-1" }
```

Response `200 OK` with an empty body on success. After a successful change the client must use the
new password for subsequent Basic-auth requests.

### Authentication failures

`401 Unauthorized` when credentials are missing, wrong, or malformed. The body uses the standard
problem shape (`application/problem+json`):

```json
{ "status": 401, "title": "Unauthorized", "detail": "Authentication is required" }
```

### Public endpoints

- `GET /health`, `GET /health/**`, `GET /info` — actuator probes, no authentication.

## Ownership

Capabilities never trust a client-supplied user id. The current owner is derived from the
authenticated principal through the accounts capability's API:

- `com.ulearn.accounts.api.CurrentUserProvider#currentUser()` — the authenticated user's `id` and
  `username`, or an `AccessDeniedException` when there is none.

Capabilities scope their own queries by that owner's id (for example `WHERE owner_id = :ownerId`), so a
resource that does not exist and one owned by another identity are indistinguishable — both surface as
`404 Not Found`. Per-user isolation thus lives in the data layer, and the multi-user swap stays local to
the accounts capability.

`com.ulearn.accounts.api.OwnershipGuard#requireOwner(UUID)` remains available for the case where a
resource is already loaded and no owner-scoped query applies. On mismatch it logs the real reason and
throws an `AccessDeniedException` with a non-disclosing message ("resource not found"), surfaced as
`403 Forbidden`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `BOOTSTRAP_USERNAME` | Bootstrap user's username |
| `BOOTSTRAP_PASSWORD` | Bootstrap user's initial password (hashed with BCrypt; never logged) |

## Planned multi-user swap

The follow-up change replaces the `SecurityConfig` wiring above with registration, email/password
login, an expiring session token, and profile management, per the `user-accounts` spec. Ownership
call sites (`CurrentUserProvider`, `OwnershipGuard`) keep their contracts, so other capabilities do
not change.
