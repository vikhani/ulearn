# Proposal

## Why

The account menu exposes a **Settings** page at `/settings`, but it is currently a placeholder with
no behavior. Users need a single place to set app-wide preferences — a theme and the default
visibility applied to Courses they add — that persist with the account instead of only in one
browser.

## What Changes

- Add a **Settings** page at `/settings` where a signed-in user views and updates their app
  preferences, with success and error feedback.
- Persist per-user preferences server-side and expose them over `GET /api/preferences` and
  `PUT /api/preferences`.
- Preferences for this change:
  - **Theme** — `LIGHT`, `DARK`, or `SYSTEM` (follow the operating system).
  - **Default course visibility** — `PRIVATE` or `SHARED`, applied to Courses added afterwards.
- Apply the theme to the whole app (root `data-theme`, `SYSTEM` resolved via `prefers-color-scheme`).
- Apply the default course visibility when adding a Course, letting an explicit value on the request
  win.
- A **Settings hub layout** so later preference sections can be added without reworking the page.

Out of scope: a weekly-refresh preference (the weekly snapshot refresh in ADR-0009 is deferred; its
toggle is added with that feature, not now). No multi-user concerns — preferences hang off the
authenticated owner like every other resource.

## Capabilities

### New Capabilities

- `app-preferences`: persist and apply a user's app-wide preferences (theme, default course
  visibility) and the Settings page that edits them.

## Impact

- Backend: new `com.ulearn.preferences` capability — a `user_preferences` table (Flyway), an entity
  and repository, a service, and a `PreferencesController` (`GET`/`PUT /api/preferences`); the
  add-course path applies the saved default visibility.
- Frontend: a `SettingsPage` at `/settings`, a `usePreferences` query/mutation, theme application at
  the app root, and `AddCourseDialog` sending the preferred visibility.
- Docs: a new `docs/api/preferences.md`; the accounts/development docs link the Settings page.
- Tests: backend integration tests for the endpoints, frontend unit tests for the hook, page, and
  theme application, and a Playwright spec for the Settings page.
