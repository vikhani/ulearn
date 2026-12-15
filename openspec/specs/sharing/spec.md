# Sharing Specification

## Purpose

Publish a read-only view of a Course or Compilation through an unguessable, revocable link that exposes contents only — never progress and never private owner data (ADR-0002, ADR-0010).

## Requirements

### Requirement: Create and revoke share links

The system SHALL let the owner create a share link for a Course or Compilation they own, backed by a cryptographically random token or an optional unique custom alias, and SHALL let the owner revoke it or make the resource private so the link stops granting access.

#### Scenario: FLOW-7 — share, view anonymously, and revoke
- **WHEN** the owner creates a share link and an anonymous visitor opens it
- **THEN** the visitor sees the contents read-only, and after the owner revokes it (or sets the resource back to private) the link responds as not found

### Requirement: Public read-only view

The system SHALL serve the current contents of a shared Course or Compilation to anyone holding a valid link, without authentication, and SHALL exclude all progress and private owner data.

#### Scenario: Shared view excludes progress
- **WHEN** a shared Course or Compilation is viewed
- **THEN** no lesson or course progress and no private owner data are exposed

### Requirement: Shared lesson rows keep the title visible

The shared read-only lesson list SHALL render each Lesson's title on its own line and place the
duration and source link beneath the title, so those controls never truncate the title.

#### Scenario: Shared lesson list shows full titles
- **WHEN** a visitor views a shared course's lesson list
- **THEN** each lesson's full title is shown and the duration and YouTube link appear below the title
