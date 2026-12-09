# Design

## Context

See proposal.md - Why. The app header (`frontend/src/shared/layout/AppLayout.tsx`) renders a horizontal nav of `NavLink`s built from a static `NAV_ITEMS` array, followed by `AccountMenu` (`frontend/src/shared/layout/AccountMenu.tsx`). Today `AccountMenu` shows the username as plain text plus a single `Sign out` button, and `Account` is a top-level nav item routing to a `PlaceholderPage`. Routing is a `RouteObject[]` in `frontend/src/app/router.tsx`, mounted under an auth guard. The UI is a hand-rolled shadcn-style set in `frontend/src/components/ui/` (currently `button`, `card`, `dialog`, `input`, `label`, `progress`, `toast`), styled with Tailwind v4 tokens. Radix is already a dependency (`@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-slot`), but no dropdown/popover primitive exists.

## Goals / Non-Goals

**Goals:**

- One conventional account entry point in the header, anchored on the username.
- Menu items Settings, Account settings, and Log out, with keyboard and screen-reader support matching the rest of the UI.
- Settings/account-settings have routable destinations.

**Non-Goals:**

- Building the contents of the settings or account-settings pages (placeholders for now).
- Changing authentication, session, or backend behavior (still interim Basic auth).
- Multi-user profile management (belongs to the `user-accounts` target spec and a follow-up change).

## Decisions

### Use `@radix-ui/react-dropdown-menu` via a shadcn-style wrapper

Add a `components/ui/dropdown-menu.tsx` primitive wrapping `@radix-ui/react-dropdown-menu` and add the dependency, mirroring how `dialog.tsx` wraps `@radix-ui/react-dialog`.

- **Why**: Radix provides correct menu semantics (`role="menu"`, roving focus, Escape/arrow handling, collision-aware positioning), consistent with the existing Dialog primitive and Tailwind token styling.
- **Alternatives**: reuse `Dialog` (rejected: modal semantics, not a menu); hand-roll a popover with click-outside handling (rejected: re-implements focus and keyboard behavior Radix already solves); native `<details>`/`<summary>` (rejected: poor menu semantics and styling control).

### Navigate to routes rather than open a modal

Menu items are navigation: Settings → `/settings`, Account settings → `/settings/account`, both rendering `PlaceholderPage` for now. Log out keeps its existing behavior (clear auth, redirect to `/login`).

- **Why**: matches the existing route-based navigation model, gives bookmarkable URLs, and keeps page contents out of scope.
- **Alternatives**: open settings in a Dialog (rejected: settings are a destination, not a modal task; inconsistent with other pages); a nested submenu for account settings (rejected: unnecessary depth for two items).

### Username becomes the trigger; remove the standalone Account nav item

`AccountMenu` renders a `Button` showing the username (plus a chevron) that triggers the menu; `Account` is removed from `NAV_ITEMS`, and the separate `Sign out` button is removed.

- **Why**: a single account affordance is what was requested; it removes the duplicated top-level entry and the orphaned sign-out button.
- **Alternatives**: keep `Account` in the nav and add the dropdown too (rejected: duplication the request explicitly wanted removed).

## Risks / Trade-offs

- **Removing the `/account` route** → it only ever rendered a placeholder; low impact. Note the route removal in the change summary.
- **Placeholder destinations are inert** → acceptable and explicitly in scope; real settings pages are a follow-up.
- **New runtime dependency** → small, well-maintained, and consistent with the Radix set already shipped.
- **Dropdown accessibility regressions** → mitigated by using the Radix primitive rather than custom code.

## Migration Plan

Frontend-only, no data migration. Deploy with the normal frontend build; rollback is reverting the commit (the removed `/account` route had no persisted state).

## Open Questions

- None material: route names and placeholder content can change later without affecting the spec or task breakdown.
