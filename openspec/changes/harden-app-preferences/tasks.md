# Tasks

## 1. OpenSpec

- [x] 1.1 Add the `harden-app-preferences` change with an `app-preferences` delta; verify `openspec validate --changes --strict` passes.

## 2. Backend hardening

- [x] 2.1 Make `PreferencesService.updatePreferences` an idempotent upsert (`INSERT ... ON CONFLICT (user_id) DO UPDATE`, setting `updated_at`), so concurrent first saves converge and both succeed.
- [x] 2.2 Map the preference visibility to `CourseVisibility` with an explicit switch instead of `valueOf(preferred.name())`.
- [x] 2.3 Consolidate the default preference values to `PreferencesView.defaults()` and have the service fallback reuse it.
- [x] 2.4 Integration-test concurrent first saves (one row, both 200) and an unknown preference value (400).

## 3. Frontend consistency

- [x] 3.1 Refactor `PreferencesForm` onto `react-hook-form` + `zod` (controller + schema), removing the `useState`/`key` remount.
- [x] 3.2 Clear the preferences query cache and `data-theme` on sign out.
- [x] 3.3 Add a test asserting the add-course request body carries the visibility and a test for the sign-out theme reset.

## 4. Verification

- [x] 4.1 Run `make lint`, `make test`, `./gradlew --no-daemon build` (backend), and `npm run build` (frontend).
- [x] 4.2 Run the frontend and Java reviewer subagents and resolve findings.
- [ ] 4.3 Open the pull request; do not merge.
