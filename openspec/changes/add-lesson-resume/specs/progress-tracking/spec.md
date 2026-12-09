# Spec Delta

## ADDED Requirements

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
