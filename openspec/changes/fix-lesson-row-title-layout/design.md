# Design

## Context

See proposal.md — Why. Both lesson lists render each Lesson as a single-line flexbox row: a fixed
position number, a `min-w-0 flex-1` title wrapper, then the trailing controls (course detail adds a
status badge and mark/clear buttons; both lists add a duration and a YouTube link). Tailwind's
`truncate` on the title, combined with the narrow `minmax(0,1fr)` list column on `lg`, lets the title
absorb all shrinkage and collapse. There is no CSS module involved; layout is Tailwind utilities in
the JSX.

## Goals / Non-Goals

**Goals:**
- Keep the full lesson title visible in both lists at every breakpoint.
- Move the controls beneath the title so they no longer compete for horizontal space.
- Keep the two lists visually consistent and preserve existing role/label-based selectors used by
  unit and e2e tests.

**Non-Goals:**
- Changing the page grid, the player, progress, or any data/API behavior.
- Redesigning the badge, buttons, duration, or link.

## Decisions

- **Two-line row layout** (chosen): the `<li>` becomes a `flex flex-col`; line one holds the position
  number and a title wrapper that no longer truncates (the title wraps), and line two holds the
  controls in a wrapping flex row indented to align under the title (`pl-9`, matching the `w-6`
  position plus `gap-3`). This guarantees the title its full width regardless of control count.
- **Remove `truncate` from the title.** Wrapping is preferred over ellipsis here; a title is the
  primary content of the row. Alternatives: keep `truncate` with `shrink-0` controls plus a title
  `min-width` — still collapses in the narrow column; or `flex-wrap` on the current single line —
  controls wrap but the title can still truncate. Both were rejected as they do not reliably keep the
  title readable.
- **Apply the same structure to `PublicLessonList`** so both lists stay consistent and the shared
  view is fixed too (its row has no badge/actions, so only title, duration, and link are involved).

## Risks / Trade-offs

- [Rows grow taller (two lines).] → Acceptable: correctness of the title outweighs compactness, and
  rows already wrap to two lines for unavailable lessons.
- [Tests asserting row `textContent` order.] → Selectors are role/aria-label based; re-run unit and
  e2e suites and adjust any regex/order assertions in `CourseDetailPage.test.tsx` and
  `PublicSharePage.test.tsx`.
