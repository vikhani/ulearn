# Progress Tracking Specification

## Purpose

Derive each user's Lesson and Course progress by tracking playback inside ulearn's embedded player (ADR-0001), with manual adjustment for anything the player cannot observe.

## Requirements

### Requirement: Automatic progress in the embedded player

The system SHALL track Lesson progress automatically while the user watches inside ulearn and SHALL mark the Lesson complete at a configured threshold of its duration.

#### Scenario: FLOW-3 — watch a Lesson to completion
- **WHEN** a user watches a Lesson in ulearn past the completion threshold
- **THEN** the Lesson is recorded complete and the Course progress updates

### Requirement: Manual progress adjustment

The system SHALL let the user mark a Lesson complete or clear that mark, with the manual mark taking precedence over automatic tracking until it is cleared.

#### Scenario: FLOW-4 — manually mark and clear a Lesson
- **WHEN** a user marks a Lesson complete, then clears the mark
- **THEN** the manual completion counts toward Course progress until it is cleared, after which automatic tracking governs again

### Requirement: Course progress and completion

The system SHALL compute Course progress as completed Lessons over all Lessons, report it as undefined (null) only for an empty playlist, and mark a Course complete only when every Lesson is complete.

#### Scenario: Progress reflects completed Lessons
- **WHEN** a Course has N Lessons and C of them are complete
- **THEN** the reported progress is C/N and the Course is complete only when every Lesson is complete
