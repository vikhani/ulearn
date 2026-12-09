# Proposal

## Why

The account menu exposes an **Account settings** page at `/settings/account`, but it is currently a
placeholder. Users need to see who they are signed in as, set a display name, and change their
password. The `user-accounts` target spec already defines profile management and password change;
this change implements the parts that make sense before the full multi-user swap (ADR-0008) and
removes the interim model's startup credential refresh, which would otherwise overwrite a password
the user has changed.

## What Changes

- Add an **Account settings** page at `/settings/account`: shows the username (read-only), edits the
  **display name**, provides a **change-password** form, and offers **log out**.
- Extend `GET /api/account` to return `displayName` and add `PATCH /api/account` to update it.
- Add `PUT /api/account/password` to change the password after confirming the current one. The new
  password is stored as a salted BCrypt hash; a wrong current password leaves the existing password
  unchanged.
- Change the bootstrap initializer to **seed the credential once**: the password hash is created only
  when the user has no credential, so a password changed through the API persists across restarts
  (replaces the current refresh-on-every-start behavior).
- After a successful password change the client re-stores its session credentials so subsequent
  requests use the new password.

Out of scope: registration, email login, and expiring session tokens — those stay in the deferred
multi-user swap (ADR-0008). This change keeps HTTP Basic with the single bootstrap identity; it only
stops the environment password from clobbering a user-set one.

## Capabilities

### Modified Capabilities

- `user-accounts`: adds interim profile management (display name), password change with the target
  spec's password-storage rule, and the account-settings page; the bootstrap credential becomes
  seed-only.

## Impact

- Backend: `AccountController` (`GET`/`PATCH /api/account`, `PUT /api/account/password`), a profile
  service, `BootstrapUserInitializer` (seed-only), and the `users.display_name` write path; new
  integration tests.
- Frontend: an `AccountSettingsPage`, a `useAccount`/`useUpdateProfile`/`useChangePassword` API
  module, the auth store gains a way to replace the stored password, and the account dropdown points
  at the real page.
- Docs/ADR: `docs/api/accounts.md` and the ADR-0008 consequences are updated for the seed-only
  behavior (a new ADR records the decision).
- Tests: backend integration tests, frontend unit tests, and a Playwright spec for the page.
