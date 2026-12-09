# Proposal

## Why

Account access is currently split across the app header: a top-level `Account` nav item that only opens a placeholder, and a bare `Sign out` button sitting next to the username. There is no single, conventional place to reach settings, and no account-settings surface at all. Consolidating account actions into a menu anchored on the username gives one discoverable account entry point.

## What Changes

- Add an account menu (dropdown) opened from the signed-in username in the app header.
- Menu items: **Settings**, **Account settings**, **Log out**.
- Add `/settings` and `/settings/account` routes. Their contents are placeholder pages for now; this change wires the navigation only.
- Remove `Account` from the top-level navigation and remove the standalone `Sign out` button from the header.
- Add a dropdown-menu UI primitive (`components/ui/dropdown-menu.tsx`) built on `@radix-ui/react-dropdown-menu`, matching the existing shadcn-style components.

## Capabilities

### New Capabilities

<!-- None: this change adds a requirement to an existing capability. -->

### Modified Capabilities

- `user-accounts`: Adds a requirement that a signed-in user reaches account actions (Settings, Account settings, Log out) through a menu opened from the displayed username, and that `Account` is not a top-level navigation item.

## Impact

- Frontend: `frontend/src/shared/layout/AccountMenu.tsx` (rewritten as a dropdown), `frontend/src/shared/layout/AppLayout.tsx` (nav item removed), `frontend/src/app/router.tsx` (new routes), new `frontend/src/components/ui/dropdown-menu.tsx`, `frontend/package.json` (adds `@radix-ui/react-dropdown-menu`).
- Tests: `frontend/src/shared/layout/AccountMenu.test.tsx`, `frontend/src/App.test.tsx`.
- No backend or API changes.
