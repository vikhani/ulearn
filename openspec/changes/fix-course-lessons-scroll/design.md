# Design

## Context

See proposal.md — Why. On the wide layout the course detail renders a grid with the player and the
Lessons list side by side (`CourseDetailPage.tsx`). The list is a plain `<ol>` grid item that grows
with its content; every ancestor is `overflow: visible`, so the page (not the list) scrolls. When the
list is taller than the viewport the last Lesson is below the fold, reachable only by scrolling the
page past the player — and an embedded YouTube iframe captures wheel/touch scroll, so that scroll
frequently stalls.

## Goals / Non-Goals

**Goals:**
- Make every Lesson reachable on the wide layout by scrolling the list itself.
- Keep the narrow layout on the existing page scroll.
- Keep the change local to the course detail page.

**Non-Goals:**
- Changing the page grid, the player, or the row layout from the previous change.
- Adding an iframe scroll-passthrough overlay (the bounded list makes it unnecessary).

## Decisions

- **Match the list to the player's height and scroll it within that height** (chosen): wrap the
  lessons `<ol>` in a `lg:relative lg:min-h-0` grid item and make the list itself
  `lg:absolute lg:inset-0 lg:overflow-y-auto lg:overscroll-contain`. On wide layouts the wrapper
  stretches to the grid row (whose height is set by the player, since the out-of-flow list no longer
  contributes to it), so the list fills exactly the player's height and scrolls internally. Below
  `lg` the list stays in normal flow on the page scroll. `overscroll-contain` stops the list scroll
  from chaining to the page.
- Alternatives considered: a **fixed `max-height` on the list** (a viewport/offset-based bound is
  fragile — it either fails to scroll short lists or leaves the list taller than the player, and a
  section-height + flex refactor fought the player's `aspect-video` height); a **sticky sidebar**
  (keeps the player visible but adds position/height coupling and can overlap the header); an
  **iframe scroll-passthrough overlay** (fixes only the scroll-capture symptom, not the reachability
  of a list taller than the viewport).

## Risks / Trade-offs

- [The list is always the player's height, so a very short list shows trailing empty space.] →
  Acceptable; it aligns the list with the player and keeps the layout stable.
- [At very short viewports the player itself does not fit, so the page still scrolls slightly.] →
  Acceptable; the list scrolls on its own regardless, which is what guarantees reachability.
