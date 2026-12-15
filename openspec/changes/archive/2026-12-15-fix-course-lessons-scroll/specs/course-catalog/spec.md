# Spec Delta

## ADDED Requirements

### Requirement: Lessons list scrolls independently on wide layouts

On the wide two-column course detail layout, the Lessons list SHALL be bounded to the available
viewport height and scroll on its own, so every Lesson is reachable without scrolling the page past
the player. On narrow layouts it SHALL use the normal page scroll.

#### Scenario: Reaching the last Lesson on a wide layout
- **WHEN** the owner views a course with more Lessons than fit beside the player on a wide layout
- **THEN** the Lessons list scrolls independently and the last Lesson is reachable

#### Scenario: Narrow layout keeps page scroll
- **WHEN** the owner views the course on a narrow, single-column layout
- **THEN** the Lessons list uses the normal page scroll
