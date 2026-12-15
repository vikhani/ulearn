# Tasks

## 1. Design tokens, backdrop, and fallbacks

- [x] 1.1 In `frontend/src/index.css`, add glass tokens (`--glass-bg`, `--glass-blur`, `--glass-border`, `--glass-highlight`, `--glass-shadow`) for `:root[data-theme='light']` and `:root[data-theme='dark']` (including the `prefers-color-scheme` fallback block) and expose a `.glass` utility composing the tint, `backdrop-filter` with the `-webkit-` prefix, border, specular inset highlight, and shadow; verify with `cd frontend && npm run typecheck && npm run lint`.
- [x] 1.2 In `frontend/src/index.css`, add the fixed ambient gradient backdrop layer (`position: fixed; inset: 0; z-index: -1;`) with light/dark variants built from accent-tinted radial gradients at low alpha; verify visually with `npm run dev` in both themes.
- [x] 1.3 In `frontend/src/index.css`, add the fallbacks (`@media (prefers-reduced-transparency: reduce)` and `@supports not (backdrop-filter: blur())` render opaque `--bg`; `@media (prefers-contrast: more)` strengthens the border and tint); verify by toggling the matching OS settings.
- [x] 1.4 Add a `visual-language` section to `docs/testing.md` covering the ambient backdrop and the reduced-transparency / increased-contrast / unsupported-blur fallbacks, marking the CSS-only fallbacks as manually verified; verify the section renders and names only existing files.

## 2. Apply the material to chrome and overlays

- [x] 2.1 In `frontend/src/shared/layout/AppLayout.tsx`, make the `header` sticky (`sticky top-0 z-40`) and apply the glass surface full-width while keeping the inner `nav` at `max-w-5xl`; extend `shared/layout/AppLayout.test.tsx` to assert the sticky and glass classes and confirm content scrolls under the header; verify with `cd frontend && npm test`.
- [x] 2.2 In `frontend/src/components/ui/dialog.tsx`, apply the glass surface to `DialogContent` while keeping the dim `DialogOverlay`; assert the glass class in the dialog test; verify with `cd frontend && npm test`.
- [x] 2.3 In `frontend/src/components/ui/dropdown-menu.tsx`, apply the glass surface to `DropdownMenuContent`; assert it in `shared/layout/AccountMenu.test.tsx`; verify with `cd frontend && npm test`.
- [x] 2.4 In `frontend/src/components/ui/toast.tsx`, apply the glass surface to the sonner `toast` class in `toastOptions`; verify with `cd frontend && npm test`.
- [x] 2.5 Add a test asserting a content surface stays opaque (e.g. `Card` in `components/ui/ui.test.tsx` does not carry the glass class); verify with `cd frontend && npm test`.
- [x] 2.6 Extend the `visual-language` section in `docs/testing.md` with the frontend unit tests added in 2.1–2.5; verify the referenced test files exist.

## 3. End-to-end verification

- [x] 3.1 Add `tests/glass-chrome.spec.ts`: assert the top navigation's computed `backdrop-filter` contains `blur(` and that it is sticky, that content passes beneath it on scroll, and that a dialog and the account menu render with a translucent background; verify with `npm run test:e2e tests/glass-chrome.spec.ts`.
- [x] 3.2 Extend the `visual-language` section in `docs/testing.md` with the Playwright spec from 3.1; verify the referenced spec file exists and the document still renders.

## Workflow follow-up

- Run `make lint` (frontend ESLint, `openspec validate --changes --strict`, agent-config validation) and fix any findings.
- Run the `code-reviewer-frontend` subagent on the finished change and resolve findings before opening the PR.
- Open one PR for this change from a branch cut off the integration branch.
- Archive the change after the project's review requirements are satisfied.
