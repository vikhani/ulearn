# app-preferences Specification

## Purpose

Persist each owner's app-wide preferences (theme and default course visibility) server-side and apply them across ulearn: the theme at the app root and the default course visibility to Courses the owner adds, editing both from the Settings page at `/settings`. Preferences hang off the authenticated owner like every other resource (ADR-0008).

## Requirements

### Requirement: Persist and apply per-user app preferences

The system SHALL store each signed-in user's app preferences and SHALL return them for the current
session, defaulting to `LIGHT` theme and `PRIVATE` default course visibility when a user has not set
them.

#### Scenario: Defaults are returned before any change
- **WHEN** a user who has never changed their preferences loads the Settings page
- **THEN** the system returns the theme `LIGHT` and the default course visibility `PRIVATE`

#### Scenario: Saved preferences are returned in the same session
- **WHEN** a user saves a preference and reloads the Settings page
- **THEN** the saved value is returned

### Requirement: Theme preference

The app SHALL apply the user's theme preference, where `SYSTEM` follows the operating system's
`prefers-color-scheme`.

#### Scenario: Explicit theme is applied
- **WHEN** the user selects the `DARK` theme and saves
- **THEN** the app applies the dark theme immediately and after a reload

#### Scenario: System theme follows the operating system
- **WHEN** the user selects `SYSTEM` and the operating system is set to light
- **THEN** the app renders the light theme, and follows a later operating-system change to dark

### Requirement: Default course visibility preference

The system SHALL apply the user's default course visibility preference to Courses they add, and an
explicit visibility supplied on the add-course request SHALL take precedence.

#### Scenario: New course uses the preferred visibility
- **WHEN** a user whose default course visibility is `SHARED` adds a course without specifying a
  visibility
- **THEN** the created Course is `SHARED`

#### Scenario: Explicit visibility wins over the preference
- **WHEN** a user whose default course visibility is `SHARED` adds a course and explicitly requests
  `PRIVATE`
- **THEN** the created Course is `PRIVATE`

### Requirement: Settings page

The Settings page at `/settings` SHALL let the signed-in user view and change their app preferences
and SHALL confirm a successful save and report a failed one.

#### Scenario: Changing a preference from the Settings page
- **WHEN** the user changes the theme and default course visibility and saves
- **THEN** the settings are persisted, the app reflects the theme, and a success message is shown

#### Scenario: A failed save is reported
- **WHEN** saving preferences fails
- **THEN** the page reports the failure and does not apply the change

### Requirement: Preference writes are robust and validated

The system SHALL persist preference writes idempotently under concurrency and SHALL reject unknown
preference values with `400 Bad Request`.

#### Scenario: Concurrent first saves produce one row
- **WHEN** two preference saves for the same owner who has no saved row run concurrently
- **THEN** exactly one row is stored, both requests succeed, and neither returns a server error

#### Scenario: Unknown preference values are rejected
- **WHEN** a save request contains a theme or default course visibility that is not a known value
- **THEN** the system rejects it with `400 Bad Request` and stores nothing

### Requirement: Signed-out sessions do not retain preferences

The app SHALL stop applying a user's theme and SHALL discard cached preferences when that user signs
out.

#### Scenario: Theme resets on sign out
- **WHEN** a signed-in user who selected the `DARK` theme signs out
- **THEN** the app no longer applies the dark theme and follows the operating system preference
