# Design

## Context

Authentication is staged (ADR-0008): HTTP Basic against a single bootstrap user. Every existing
resource is scoped to the authenticated owner through `CurrentUserProvider`, and this change adds no
new identity concept — preferences hang off the owner like Courses or Plans. See `proposal.md - Why`
for motivation and `specs/app-preferences/spec.md` for the requirements this design satisfies.

The `/settings` route currently renders a placeholder. This design covers how the placeholder becomes
the Settings hub and how the two preferences are stored and applied.

## Goals / Non-Goals

**Goals:**

- Persist preferences per owner server-side, so they follow the account rather than one browser.
- Apply the theme app-wide and the default course visibility on the add-course path.
- Structure the page so later preference sections can be added without reworking the layout.

**Non-Goals:**

- Prescribing the visual design of the page beyond the section-card structure.
- A weekly-refresh preference (deferred with ADR-0009).
- Multi-user or per-session preferences; there is one owner per credential in the interim model.

## Decisions

### Store preferences in a dedicated `user_preferences` table keyed by user id

A row holds one owner's preferences, keyed by `user_id` (primary key, FK to `users`). "No row" means
"never saved", so reads fall back to the documented defaults and the first save inserts a row
(`PreferencesService.updatePreferences`), rather than materializing a row per user up front.

- Why not columns on `users`: keeps preference concerns in the preferences capability and avoids
  widening the identity table for every future preference group.
- Why not client-only storage: preferences must survive a browser change and be honoured server-side
  when adding a Course.
- Alternative considered: a key/value preferences table. Rejected as over-general for two known,
  strongly-typed fields.

### Enum preferences stored as `TEXT`, validated at the API boundary

`theme` and `default_course_visibility` are `TEXT` columns with schema defaults (`LIGHT`, `PRIVATE`),
mapped with `@Enumerated(EnumType.STRING)`. Invalid values in a request body are rejected by bean
validation on `UpdatePreferencesRequest`.

- Why not a database enum type: string columns are simpler to evolve and read; the API contract is
  the validation point.
- Trade-off: the database does not constrain the value set, so writes must go through the service.

### Theme applied at the app root via `data-theme`

`ThemeSync` reads the stored theme and `theme.ts` sets `data-theme` (`light`/`dark`) on
`document.documentElement`. `SYSTEM` resolves through `matchMedia('(prefers-color-scheme: dark)')` and
re-resolves on the OS `change` event, so no reload is needed.

- Why not CSS-only `prefers-color-scheme`: the user's explicit choice must override the OS.
- Trade-off: the theme is applied after preferences load, so there can be a brief default-theme flash
  before the query resolves.

### Default course visibility is resolved server-side; explicit value wins

The authoritative default lives in the catalog: when `POST /api/courses` omits a visibility,
`CourseService.resolveVisibility` asks `AppPreferences.defaultCourseVisibility()` and falls back to
`PRIVATE` when no row is stored. `AddCourseDialog` also seeds the request with the owner's saved
preference as an explicit value, so the add request is correct even before the preferences query
settles; an explicit `visibility` on the request always takes precedence. The client value is a
convenience, not the source of truth — the server resolves the same default on its own.

### Settings hub layout with one card per preference section

The page is a saved-once form of section cards (Appearance, Courses) rather than a flat control list,
so a later section (for example the deferred weekly refresh) is added as another card without
reworking the page.

## Risks / Trade-offs

- **Default-theme flash before preferences load** → Accepted for now; the default matches the server
  default (`LIGHT`), and a future change could seed the theme before first paint if it becomes
  noticeable.
- **`TEXT` columns do not enforce the value set** → All writes go through `PreferencesService`, and
  the controller validates request enums, so the only writer is constrained.
- **Contract drift between the schema defaults and `PreferencesView.defaults()`** → Both are the same
  two values; the API doc (`docs/api/preferences.md`) states them, and the integration test asserts
  the no-row read returns them.

## Migration Plan

- Flyway `V10__user_preferences.sql` is additive: it creates the table only. There is no backfill;
  existing users read defaults until their first save.
- Rollback: revert the migration and drop `user_preferences`; no other table references it.
- Deploy order is backend first (table + endpoints), then frontend, since the frontend tolerates a
  missing preference row and the backend ignores the page.

## Open Questions

- Whether the deferred weekly-refresh preference (ADR-0009) becomes a third section card is a
  follow-up concern; it does not change this change's specs or tasks.
