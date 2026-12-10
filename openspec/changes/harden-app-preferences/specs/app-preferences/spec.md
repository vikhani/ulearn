# Spec Delta

## ADDED Requirements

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
