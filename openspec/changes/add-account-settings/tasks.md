# Tasks

## 1. OpenSpec

- [x] 1.1 Add the `add-account-settings` change with a `user-accounts` delta and a `design.md`; verify `openspec validate --changes --strict` passes.

## 2. Backend: profile and password

- [x] 2.1 Extend `AccountController`'s `GET /api/account` to include `displayName`; add `PATCH /api/account` to update the display name (trimmed, length-bounded, clearable) via `CurrentUserProvider`.
- [x] 2.2 Add `PUT /api/account/password` verifying the current password and policy (min 8 chars, differs from the current), storing a BCrypt hash and rejecting a wrong current password without revealing which field failed.
- [x] 2.3 Make `BootstrapUserInitializer` seed the credential only when absent (no refresh on startup); keep creating the user row idempotently.
- [x] 2.4 Integration tests: read/update/clear display name; change password success, wrong current, weak new; changed password survives a simulated restart.

## 3. Frontend: account settings page

- [x] 3.1 Add a `useAccount` query plus `useUpdateProfile` and `useChangePassword` mutations (`GET`/`PATCH /api/account`, `PUT /api/account/password`).
- [x] 3.2 Add an `AccountSettingsPage` at `/settings/account` (replace the placeholder): username read-only, editable display name with save, change-password form, and log out, with success/error feedback.
- [x] 3.3 Add a way for the auth store to replace the stored password on a successful change so later requests use the new credentials.
- [x] 3.4 Unit-test the hooks and the page (display-name save, password change success and failure, credential refresh).

## 4. Documentation and ADR

- [x] 4.1 Update `docs/api/accounts.md` for the new endpoints and the seed-only behavior.
- [x] 4.2 Add an ADR recording the seed-only bootstrap credential decision and its consequence; adjust ADR-0008's consequences to point at it.

## 5. Verification

- [x] 5.1 Run `make lint`, `make test`, `./gradlew --no-daemon build` (backend), and `npm run build` (frontend).
- [x] 5.2 Add a Playwright spec for the account settings page (update the display name; change the password and stay signed in) using role/label selectors and no fixed timeouts.
- [x] 5.3 Run the frontend and Java reviewer subagents and resolve findings.
- [x] 5.4 Open the pull request; do not merge.

## Workflow follow-up

- The full multi-user swap (registration, email login, expiring sessions) remains the deferred
  `user-accounts` target (ADR-0008) and is not part of this change.
- Archive this change after review and merge the requirements into `openspec/specs/user-accounts/spec.md`.
