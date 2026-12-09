# Tasks

## 1. OpenSpec

- [ ] 1.1 Add the `add-app-preferences` change with an `app-preferences` delta; verify `openspec validate --changes --strict` passes.

## 2. Backend preferences capability

- [ ] 2.1 Add a `user_preferences` migration (Flyway `V10`), keyed by `user_id` with `theme` and `default_course_visibility` (both non-null with defaults) and `updated_at`.
- [ ] 2.2 Add the `com.ulearn.preferences` capability: entity, repository, service, and `PreferencesController` exposing `GET /api/preferences` and `PUT /api/preferences` scoped to the authenticated owner via `CurrentUserProvider`.
- [ ] 2.3 Apply the saved default course visibility in the add-course path when the request omits an explicit visibility; keep the existing `PRIVATE` default when no preference is stored.
- [ ] 2.4 Integration-test the endpoints (defaults, save + read back, owner scoping) and the default-visibility application.

## 3. Frontend Settings page

- [ ] 3.1 Add a `usePreferences` query and a `useUpdatePreferences` mutation (`GET`/`PUT /api/preferences`).
- [ ] 3.2 Add a `SettingsPage` at `/settings` with theme and default-course-visibility controls, a save action, and success/error feedback (replace the placeholder route).
- [ ] 3.3 Apply the theme at the app root (`data-theme`, `SYSTEM` via `prefers-color-scheme`) and apply it on load and on change.
- [ ] 3.4 Send the preferred visibility from `AddCourseDialog` (an explicit value still wins) and keep the course list in sync.
- [ ] 3.5 Unit-test the hook, the Settings page (save success and failure), and theme application.

## 4. Documentation

- [ ] 4.1 Add `docs/api/preferences.md` documenting the endpoints and the preference model.

## 5. Verification

- [ ] 5.1 Run `make lint`, `make test`, `./gradlew --no-daemon build` (backend), and `npm run build` (frontend).
- [ ] 5.2 Add a Playwright spec covering the Settings page (change a preference, reload, assert it persists) using role/label selectors and no fixed timeouts.
- [ ] 5.3 Run the frontend and Java reviewer subagents and resolve findings.
- [ ] 5.4 Open the pull request; do not merge.

## Workflow follow-up

- Add the weekly-refresh preference when the deferred weekly snapshot refresh (ADR-0009) lands.
- Archive this change after review and add the `app-preferences` requirement to `openspec/specs/`.
