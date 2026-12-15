# Spec Delta

## ADDED Requirements

### Requirement: Lesson rows keep the title visible

The course detail lesson list SHALL render each Lesson's title on its own line, unconstrained by the
lesson's controls, and SHALL place the status, manual actions, duration, and source link beneath the
title so they never crowd it out.

#### Scenario: Long title in the narrow list column
- **WHEN** the owner views a course whose lesson list renders in the narrow column of the two-column layout
- **THEN** each lesson's full title is shown (wrapping as needed) and the status badge, mark/clear actions, duration, and YouTube link appear below the title
