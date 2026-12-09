# user-accounts Specification

## Purpose

Covers user accounts: authentication and session lifecycle, access to profile and account settings from the app header, and per-user ownership of study resources.

## Requirements

### Requirement: Account menu in the app header

The system SHALL let an authenticated user reach account actions from a menu opened via their displayed username in the app header, SHALL NOT present account actions as a standalone top-level navigation item, and SHALL NOT show the account menu to a signed-out visitor.

#### Scenario: Signed-in user opens the account menu
- **WHEN** an authenticated user activates their displayed username in the app header
- **THEN** the system opens a menu containing the account actions

#### Scenario: Menu presents the account actions
- **WHEN** the account menu is open
- **THEN** it offers Settings, Account settings, and Log out

#### Scenario: Open settings
- **WHEN** the user selects Settings from the account menu
- **THEN** the system navigates to the settings page

#### Scenario: Open account settings
- **WHEN** the user selects Account settings from the account menu
- **THEN** the system navigates to the account settings page

#### Scenario: Log out from the account menu
- **WHEN** the user selects Log out from the account menu
- **THEN** the system ends the session and returns the user to the sign-in page

#### Scenario: Signed-out visitor sees no account menu
- **WHEN** no user is authenticated
- **THEN** the app header shows no account menu

#### Scenario: Account is not a top-level navigation item
- **WHEN** the app header navigation is rendered
- **THEN** it contains no standalone Account entry
