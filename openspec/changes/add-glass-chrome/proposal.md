# Proposal

## Why

ulearn's interface is uniformly flat: a solid `--bg`, 1px borders, and one drop shadow on every surface (cards, nav, dialogs, menus, toasts). There is no foreground/background separation, so navigation and transient chrome read as ordinary content and the app has no sense of place or depth. Apple's Human Interface Guidelines describe a *material* layer — Liquid Glass for functional chrome, standard materials for the content layer — that creates exactly this hierarchy, while warning that the material must be used sparingly and never in the content layer. ulearn has no such layer.

> **Don't use Liquid Glass in the content layer.** ... Instead, use standard materials for elements in the content layer, such as app backgrounds.
>
> — Apple HIG, [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)

## What Changes

- Introduce a glass material (translucent tint + backdrop blur + specular edge + elevation) applied only to functional chrome and transient overlays.
- Add a fixed, low-contrast, accent-tinted ambient gradient behind the content so the material has something to sample and the app gains depth.
- Make the top navigation a sticky header holding a floating glass pill so page content scrolls beneath its glass surface.
- Keep the content layer opaque (course cards, lesson rows, forms, progress panels).
- Respect reduced-transparency and increased-contrast preferences, and fall back to opaque surfaces when backdrop blur is unsupported.

## Capabilities

### New Capabilities

- `visual-language`: the app's material and layering rules — where the glass material may be used, the ambient gradient backdrop, and the legibility and accessibility constraints on translucent surfaces.

### Modified Capabilities

<!-- None: no existing capability's requirements change. -->

## Impact

- **Frontend (styles)**: `frontend/src/index.css` gains glass, backdrop, and ambient tokens plus a `.glass` utility and fallbacks; `shared/layout/AppLayout.tsx` becomes a sticky header holding a floating glass nav pill; `components/ui/dialog.tsx`, `components/ui/dropdown-menu.tsx`, and `components/ui/toast.tsx` become glass overlay surfaces. `features/auth/LoginPage.tsx` and `features/sharing/PublicSharePage.tsx` drop their opaque page-wrapper background so the global backdrop shows on every page. `Card`, buttons, inputs, and the feature pages' content are otherwise unchanged.
- **No backend, API, or data changes**, and no change to existing capability behavior.
- **Tests/docs**: frontend unit tests for the touched components, one Playwright spec, and a `docs/testing.md` mapping.
- **Constraint**: the material is limited to four surfaces (nav, dialogs, menus, toasts); content surfaces stay opaque, per Apple's "don't use Liquid Glass in the content layer."
