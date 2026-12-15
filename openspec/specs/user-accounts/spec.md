# User Accounts Specification

## Purpose

Scope all study data to an identified owner. The first version authenticates a single bootstrap user with HTTP Basic (ADR-0008); the multi-user account model (registration, login, sessions, profile) is the target a follow-up change will implement. Account actions are reached from a menu in the app header.

## Requirements

### Requirement: Authenticated, owner-scoped access

The system SHALL authenticate the user and SHALL scope every Course, Goal, Study Plan, Compilation, and share link to its authenticated owner, denying access to resources owned by another user.

#### Scenario: Owner access is scoped to the authenticated user
- **WHEN** an authenticated user requests a resource they own
- **THEN** the system returns it, and a request for a resource owned by another user is denied without revealing its contents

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

### Requirement: View and update profile

The system SHALL let the authenticated user view their username and display name and SHALL let them
update the display name, returning the updated profile.

#### Scenario: Read the profile
- **WHEN** an authenticated user loads the account settings page
- **THEN** the system returns the username and the current display name

#### Scenario: Update the display name
- **WHEN** an authenticated user submits a new display name
- **THEN** the system persists the trimmed display name and returns the updated profile

#### Scenario: Clear the display name
- **WHEN** an authenticated user submits an empty display name
- **THEN** the display name is cleared and the profile is returned

### Requirement: Change password

The system SHALL let the authenticated user change their password by confirming the current password
and providing a new password that meets the password policy, and SHALL store only a salted one-way
hash and never persist or log the plaintext.

#### Scenario: Change password with the correct current password
- **WHEN** an authenticated user submits the correct current password and an acceptable new password
- **THEN** the system stores a new hash and the user authenticates with the new password

#### Scenario: Wrong current password is rejected
- **WHEN** an authenticated user submits an incorrect current password
- **THEN** the system rejects the request with a validation error and leaves the existing password
  unchanged

#### Scenario: Weak new password is rejected
- **WHEN** an authenticated user submits a new password that does not meet the policy
- **THEN** the system rejects the request with a validation error describing the unmet policy and
  leaves the existing password unchanged

### Requirement: Bootstrap credential is seeded once

The system SHALL create the bootstrap account's credential only when it does not already exist, so a
password changed through the API persists across restarts.

#### Scenario: A changed password survives a restart
- **WHEN** the user changes their password and the application restarts
- **THEN** the stored credential is unchanged and the user authenticates with the new password

#### Scenario: First start seeds the configured password
- **WHEN** the application starts with no stored credential for the bootstrap user
- **THEN** the credential is created from the configured password

### Requirement: Account settings page

The account settings page at `/settings/account` SHALL let the authenticated user view their
username, edit their display name, change their password, and log out, and SHALL confirm success and
report failures.

#### Scenario: Update the display name from the page
- **WHEN** the user edits the display name and saves
- **THEN** the profile is updated and a success message is shown

#### Scenario: Change the password from the page
- **WHEN** the user submits the current password and a valid new password
- **THEN** the change succeeds, the client keeps working with the new password, and a success message
  is shown

#### Scenario: A failed password change is reported
- **WHEN** the user submits an incorrect current password or a weak new password
- **THEN** the page reports the error and no change is made
