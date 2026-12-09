# Tasks

## 1. Dropdown menu primitive

- [x] 1.1 Add `@radix-ui/react-dropdown-menu` to `frontend/package.json` and install it; verify install succeeds and `npm run typecheck` passes.
- [x] 1.2 Create `frontend/src/components/ui/dropdown-menu.tsx` wrapping the Radix primitive (Trigger, Content, Item, Separator, Label) with Tailwind tokens and `cn()`, matching `dialog.tsx`; verify `npm run lint` and `npm run typecheck` pass.

## 2. Header account menu

- [x] 2.1 Rewrite `frontend/src/shared/layout/AccountMenu.tsx` so the username is a button trigger opening a menu with Settings, Account settings, and Log out (Log out clears auth and redirects to `/login`); verify `AccountMenu.test.tsx` covers opening the menu, each item's action, and rendering nothing while signed out.
- [x] 2.2 Remove the `Account` entry from `NAV_ITEMS` in `frontend/src/shared/layout/AppLayout.tsx`; verify `App.test.tsx` asserts the nav no longer contains an `Account` link and still renders Courses, Compilations, and Plans.

## 3. Settings routes

- [x] 3.1 Replace the `account` route in `frontend/src/app/router.tsx` with `settings` and `settings/account` routes rendering placeholder pages; verify a routing test renders the Settings and Account settings placeholders.

## 4. Verification

- [x] 4.1 Run `npm run lint`, `npm run typecheck`, and `npm test` in `frontend/`; verify all pass.
- [x] 4.2 Smoke test in a browser: sign in, open the account menu from the username, navigate to Settings and Account settings, and log out; verify no console errors and the expected pages render.

## Workflow follow-up

- Run the `code-reviewer-frontend` subagent on the change and resolve findings before opening the pull request.
- Open the pull request from a branch cut from the integration branch.
- Archive the change with `openspec archive` once review passes and the result is verified against `openspec/specs/`.
