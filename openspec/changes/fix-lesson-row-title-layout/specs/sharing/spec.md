# Spec Delta

## ADDED Requirements

### Requirement: Shared lesson rows keep the title visible

The shared read-only lesson list SHALL render each Lesson's title on its own line and place the
duration and source link beneath the title, so those controls never truncate the title.

#### Scenario: Shared lesson list shows full titles
- **WHEN** a visitor views a shared course's lesson list
- **THEN** each lesson's full title is shown and the duration and YouTube link appear below the title
