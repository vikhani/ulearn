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

### Requirement: Lesson playback position tracking

The system SHALL record, per user and Lesson, the last playback position reported by the embedded player, kept separately from the maximum watched time used for completion. Completion SHALL continue to derive from the maximum watched time, so seeking backward never reduces recorded completion.

#### Scenario: Heartbeat records the latest position
- **WHEN** the player reports playback at a position for a Lesson
- **THEN** the Lesson's recorded last position becomes that value

#### Scenario: Seeking backward does not affect completion
- **WHEN** a user seeks back before the completion threshold after previously watching past it
- **THEN** the Lesson stays complete while the recorded last position moves back

#### Scenario: Positions are isolated between users
- **WHEN** two users study the same Lesson
- **THEN** each user's recorded playback position is independent

### Requirement: Resume playback at the last position

The system SHALL start a Lesson's video at the user's recorded last position, and SHALL start from the beginning when that position is at or beyond the completion threshold of the Lesson's duration or when the Lesson is already complete. It SHALL start from the beginning when no prior position exists.

#### Scenario: In-progress Lesson resumes
- **WHEN** a user opens a Lesson whose recorded position is before the completion threshold of its duration
- **THEN** the player starts at that recorded position

#### Scenario: Position near the end restarts
- **WHEN** a user opens a Lesson whose recorded position is at or beyond the completion threshold of its duration
- **THEN** the player starts at the beginning

#### Scenario: Completed Lesson restarts
- **WHEN** a user opens a Lesson already recorded complete
- **THEN** the player starts at the beginning

#### Scenario: Lesson without prior position starts at the beginning
- **WHEN** a user opens a Lesson with no recorded playback position
- **THEN** the player starts at the beginning

### Requirement: Per-Lesson progress visibility

The system SHALL show, for each Lesson in a Course's lesson list, the user's watched progress as a percentage and a visual indicator alongside the Lesson title and its completion status.

#### Scenario: Watched fraction is shown
- **WHEN** a Lesson has been watched up to a fraction of its duration
- **THEN** its row shows that fraction as a percentage and a progress bar

#### Scenario: Progress shown with title and status
- **WHEN** a user views a Course's lesson list
- **THEN** each Lesson row shows its title, its completion status, and its watched progress together

#### Scenario: Unwatched Lesson shows empty progress
- **WHEN** a Lesson has no watched time
- **THEN** its row shows zero percent progress
