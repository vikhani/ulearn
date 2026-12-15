# Design

## Context

See `proposal.md` for motivation and `specs/visual-language/spec.md` for requirements.

Current state (observed in the codebase):

- `frontend/src/index.css` defines a flat token set (`--bg`, `--border`, `--accent`, a single `--shadow`) mapped into Tailwind v4 via `@theme inline`, with light/dark variants selected by `data-theme` on `<html>` and a `prefers-color-scheme` fallback.
- `shared/layout/AppLayout.tsx` renders a non-sticky `header` (`border-b border-border`) with a `max-w-5xl` nav; `main` sits below it in normal flow, so content never passes under the header.
- Overlays are solid: `components/ui/dialog.tsx` (`bg-popover`), `components/ui/dropdown-menu.tsx` (`bg-popover`), and `components/ui/toast.tsx` (`bg-card`), each with `border-border shadow-token`.
- `components/ui/card.tsx` is the content-layer surface (`bg-card`); feature pages compose it.
- Theme plumbing lives in `features/preferences/theme.ts` and `ThemeSync.tsx`; `theme.test.tsx` already mocks `matchMedia`.

## Design Intent

This change follows Apple's Human Interface Guidelines for materials and color. The passages below are quoted verbatim from the published guidelines and are the intent behind each decision; the mapping table connects them to the decisions that follow.

> A material is a visual effect that creates a sense of depth, layering, and hierarchy between foreground and background elements.
>
> — Apple HIG, [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)

> Liquid Glass forms a distinct functional layer for controls and navigation elements — like tab bars and sidebars — that floats above the content layer, establishing a clear visual hierarchy between functional elements and content.
>
> — Apple HIG, Materials

> **Don't use Liquid Glass in the content layer.** Liquid Glass works best when it provides a clear distinction between interactive elements and content, and including it in the content layer can result in unnecessary complexity and a confusing visual hierarchy. Instead, use standard materials for elements in the content layer, such as app backgrounds.
>
> — Apple HIG, Materials

> **Use Liquid Glass effects sparingly.** ... Limit these effects to the most important functional elements in your app.
>
> — Apple HIG, Materials

> The *regular* variant blurs and adjusts the luminosity of background content to maintain legibility of text and other foreground elements. ... Use the regular variant when background content might create legibility issues, or when components have a significant amount of text, such as alerts, sidebars, or popovers.
>
> — Apple HIG, Materials

> **By default, Liquid Glass has no inherent color, and instead takes on colors from the content directly behind it.**
>
> — Apple HIG, [Color](https://developer.apple.com/design/human-interface-guidelines/color)

> **Apply color sparingly to the Liquid Glass material, and to symbols or text on the material.** If you apply color, reserve it for elements that truly benefit from emphasis, such as status indicators or primary actions.
>
> — Apple HIG, Color

> **Aim for sufficient color contrast in all appearances.** ... At a minimum, make sure the contrast ratio between colors is no lower than 4.5:1. For custom foreground and background colors, strive for a contrast ratio of 7:1, especially in small text.
>
> — Apple HIG, [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)

> **Include some transparency in custom component backgrounds when appropriate.** ... add transparency only to a custom component that has a visible background or bezel, and only when the component is in a neutral state, such as state that doesn't use color.
>
> — Apple HIG, Dark Mode (macOS)

| Intent (HIG) | Decision here |
| --- | --- |
| Material is a distinct functional layer over content | Glass on the shell and overlays only; Decision 3 and Decision 4 |
| Don't use it in the content layer | Content surfaces stay opaque; the non-goal on cards |
| Use it sparingly; only the most important functional elements | Four surfaces only (nav, dialogs, menus, toasts) |
| The regular variant protects legibility with a tint, not blur alone | Semi-opaque `--glass-bg` under the blur; Decisions 1 and 5 |
| Glass has no inherent color; apply color sparingly | Accent-tinted gradient at low alpha; no colored glass controls; Decision 2 |
| ≥ 4.5:1 contrast in both appearances | Legibility requirement in `specs/visual-language/spec.md` |
| Transparency only in a neutral, non-colored state | Glass confined to neutral chrome/overlays, not colored states |

## Goals / Non-Goals

**Goals:**

- Establish a glass material used only on chrome and transient overlays.
- Add a fixed ambient gradient in both themes.
- Make the nav sticky with content scrolling under its glass surface.
- Keep surfaces legible and contrast-safe, with accessibility fallbacks.

**Non-Goals:**

- Glass on content surfaces (cards, lesson rows, forms).
- Glass on the lesson player: its controls belong to the YouTube iframe, so there is nothing app-owned to style.
- A tinted-glass primary button: the nav exposes no primary action to promote.
- Any theme-preference, backend, API, or data change.
- Pointer-reactive specular motion; the material is static.

## Decisions

### 1. Tokens plus a single `.glass` utility, CSS-first

Add per-theme tokens in `index.css` — `--glass-bg` (semi-opaque tint), `--glass-blur` (`blur(24px) saturate(180%)`), `--glass-border`, `--glass-highlight` (inset top edge), `--glass-shadow`, plus `--ambient-1..3` for the backdrop — and expose one `.glass` utility composing tint + `backdrop-filter` (with `-webkit-` prefix) + border + inset highlight + shadow. Mirrors the existing `@theme inline` approach and keeps the recipe in one place. The tint is ~60% opaque so the backdrop reads through the material rather than looking flat.

Alternative: inline Tailwind utility strings per component. Rejected — scatters the recipe and makes the "sparingly" rule hard to guard.

### 2. Ambient gradient as a fixed backdrop layer

A fixed layer (`position: fixed; inset: 0; z-index: -1;`) using 2–3 accent-tinted radial gradients (`--ambient-1..3`) over the base `--bg`, one set per theme. Gives the glass something to sample and adds depth; kept low-contrast so resting text stays legible.

Alternative: a wallpaper image. Rejected — asset weight and theme parity.

### 3. Sticky header holding a floating glass pill

The header becomes `sticky top-0 z-40` and transparent; inside it the `max-w-5xl` nav is the glass surface — a `rounded-full` pill floating over the content. `main` keeps normal flow, so content scrolls under the transparent header and is blurred behind the pill: Apple's floating functional layer (Liquid Glass), not a full-bleed bar.

Alternative: a full-width glass bar. Rejected — a floating pill reads more clearly as a distinct material layer that content passes beneath.

### 4. Glass on overlays, opaque content

Apply `.glass` to `DialogContent`, `DropdownMenuContent`, and the sonner toast class; keep the dialog's dim overlay (`bg-black/60`) as the required dimming layer for contrast. Leave `Card` and all content surfaces opaque.

Alternative: glass content cards. Rejected — Apple explicitly forbids Liquid Glass in the content layer and warns that overuse distracts from content.

### 5. Fallbacks in CSS

`@media (prefers-reduced-transparency: reduce)` → opaque `--bg`; `@media (prefers-contrast: more)` → stronger border/tint; `@supports not (backdrop-filter: blur())` → opaque. No JS, works before hydration.

## Risks / Trade-offs

- **Perf: `backdrop-filter` is GPU-costly** → limited to four static surfaces, no animated blurred elements.
- **Safari needs `-webkit-backdrop-filter` and can leak blur at rounded corners** → keep the rounded corner on the blurred element and consider `isolation`.
- **Contrast over the gradient** → never rely on blur alone; a semi-opaque tint under every material.
- **Future over-application (a contributor glasses a card)** → guarded by the spec requirement and a unit test asserting content surfaces stay opaque.
- **jsdom cannot evaluate CSS media queries** → the reduced-transparency/contrast and `@supports` fallbacks are verified manually and recorded as such in `docs/testing.md`, matching existing precedent for untestable scenarios.

## Migration Plan

No data or API migration. Ship as a single frontend change; reverting the styles restores the flat appearance with no residual state.
