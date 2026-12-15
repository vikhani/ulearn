# Proposal

## Why

The `add-app-preferences` change (archived 2026-12-09) shipped the Settings page and preferences API,
but post-merge review surfaced robustness and consistency gaps: a concurrent first save can fail with
a 500, invalid preference values are not verified, the signed-out app keeps the previous user's theme,
and the frontend form departs from the repo's `react-hook-form`+`zod` convention. This change closes
those gaps without changing the preferences feature's intent.

## What Changes

- Make preference writes concurrency-safe: a first save uses an upsert so two simultaneous first
  saves for one owner produce one row and both succeed instead of one failing on the primary key.
- Reject unknown preference values with `400 Bad Request` and cover the path with a test.
- Clear the applied theme and the cached preferences when the user signs out, so a signed-out or
  next user does not inherit the previous owner's theme.
- Refactor `PreferencesForm` to `react-hook-form` + `zod`, matching the other forms in the repo.
- Consolidate the preference defaults to a single source and map the preference visibility to the
  catalog enum with an explicit switch rather than `valueOf(name)`.
- Add the missing tests: the add-course request carries the visibility, and concurrent/invalid writes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-preferences`: preference writes become concurrency-safe and value-validated, and a signed-out
  session stops applying a previous owner's theme.

## Impact

- Backend: `PreferencesService.updatePreferences` (upsert), `PreferencesController` validation, an
  explicit preference→catalog visibility mapping in `CourseService`, single-sourced defaults; new
  integration tests for concurrent and invalid writes.
- Frontend: `PreferencesForm` rewritten on `react-hook-form`+`zod`; sign-out clears the preferences
  query cache and `data-theme`; a test asserting the add-course body carries the visibility.
- No API shape change; `GET`/`PUT /api/preferences` are unchanged.
