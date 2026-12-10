# Design

## Context

`add-app-preferences` is archived; `user_preferences` (V10) is keyed by `user_id`. The service reads
"no row" as "never saved" and inserts on first save. See `proposal.md - Why` for the review findings
this change addresses and `specs/app-preferences/spec.md` for the target behavior.

## Goals / Non-Goals

**Goals:**

- Make the first save safe under concurrency and validate preference values at the boundary.
- Keep a single source of truth for the default preference values.
- Remove the signed-out theme bleed and the frontend form's convention divergence.

**Non-Goals:**

- Multi-user sessions, registration, or expiring tokens (ADR-0008); only the signed-out theme reset is
  in scope here, framed so it holds once multi-user lands.

## Decisions

### Upsert on the primary key instead of read-then-insert

`updatePreferences` writes with a Postgres `INSERT ... ON CONFLICT (user_id) DO UPDATE` (Spring Data
`@Modifying` native query, or `save` guarded by a retry on `DataIntegrityViolationException`). Two
concurrent first saves then converge on one row, and both requests succeed, instead of one 500ing on
the primary key.

- Why not optimistic locking (`@Version`): the row may not exist yet, so versioning does not cover the
  first-insert race.
- Why not a pessimistic lock: it needs a row to lock; the row does not exist on first save.

### Explicit preference→catalog visibility mapping

`CourseService` maps `DefaultCourseVisibility` to `CourseVisibility` with a `switch` rather than
`CourseVisibility.valueOf(preferred.name())`, so a future rename on either enum is a compile error
rather than a runtime `IllegalArgumentException`.

### One source for the default values

`PreferencesView.defaults()` remains the Java source of truth; the service fallback calls it, and the
entity constructor keeps the same pair. The SQL `DEFAULT`s stay as a safety net for direct inserts but
are not a second authority.

### Preferences form moves to `react-hook-form` + `zod`

`PreferencesForm` adopts the repo's form convention (controller + zod schema) and drops the
`useState`/`key` remount, so a future preference field resets from server state without relying on a
concatenated key.

### Sign out clears the applied theme and cached preferences

The auth sign-out path removes the preferences query data and clears `data-theme`, so a signed-out app
follows `prefers-color-scheme` and the next owner starts from their own preferences.

## Risks / Trade-offs

- **Native upsert bypasses the entity listener that sets `updated_at`** → set `updated_at` explicitly
  in the SQL statement (`now()`).
- **Clearing `data-theme` on sign out flashes the default theme** → acceptable; it matches the
  signed-out default and avoids showing the wrong owner's theme.

## Migration Plan

No schema change; behavior-only. Deploy backend then frontend; both are backward compatible with the
current API shape.
