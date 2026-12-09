# Design

## Context

Authentication is staged (ADR-0008): HTTP Basic against a single bootstrap user seeded from
`BOOTSTRAP_USERNAME`/`BOOTSTRAP_PASSWORD`. Today `BootstrapUserInitializer` re-encodes the configured
password and overwrites the stored hash on **every** startup (see the class javadoc and
`docs/api/accounts.md`), so a credential change made at runtime would be silently reverted on the
next restart.

## Decisions

### The bootstrap credential becomes seed-only

`BootstrapUserInitializer` must create the user row and the credential **only when absent**; when a
credential already exists it is left untouched. This is what makes a password change durable across
restarts. The environment password therefore becomes the **initial** password, not a source of truth
that is re-asserted on boot.

Consequence: rotating the password via `BOOTSTRAP_PASSWORD` no longer changes an existing account.
That is acceptable for the interim single-user model and is the behavior the full multi-user swap
assumes anyway; the change is recorded in a new ADR that supersedes the seed-every-start note in
ADR-0008.

### Password change is current-password gated

`PUT /api/account/password` requires the current password plus a new password. The server verifies
the current password against the stored BCrypt hash, validates the new password against the policy,
then stores a BCrypt hash of the new password. A wrong current password is rejected without changing
anything and without revealing which field was wrong. This satisfies the target spec's "Password
storage" and "Profile management → change password" scenarios.

### The client re-stores its session credentials

The web client keeps the Basic credentials for the tab in `sessionStorage`
(`frontend/src/shared/auth/store.ts`). After a successful password change the client replaces the
stored password so later requests authenticate; otherwise the next request would use the stale
password and 401.

### Display name is the only editable profile field now

Username is the login identity and stays read-only; `users.display_name` is already a column. The
display name is trimmed, may be cleared, and is bounded in length. Email is not modelled yet.

## Open questions resolved by this change

- Password policy: minimum 8 characters, and the new password must differ from the current one.
- Whether to keep `GET /api/account` shape: it stays, gaining `displayName` (additive).

## Risks

- Seed-only changes a documented behavior; `docs/api/accounts.md` and ADR-0008 must be updated in the
  same change so the docs do not lie.
