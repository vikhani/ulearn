# Course Compilations Specification

## Purpose

Let a user group owned Courses into an ordered Compilation and track its weighted progress (ADR-0007).

## Requirements

### Requirement: Build and manage a Compilation

The system SHALL let an authenticated user create a Compilation of Courses they own, add, remove, and reorder members without duplicates, and rename or delete it without deleting its member Courses.

#### Scenario: FLOW-6 — build a Compilation from owned Courses
- **WHEN** a user creates a Compilation and adds, orders, then removes owned Courses
- **THEN** the Compilation reflects the ordered members, rejects foreign or duplicate Courses, and deleting the Compilation keeps the member Courses

### Requirement: Weighted Compilation progress

The system SHALL report a Compilation's progress as completed Lessons over total Lessons across member Courses, undefined (null) when there are no Lessons.

#### Scenario: Weighted progress across members
- **WHEN** a user views a Compilation whose member Courses have recorded progress
- **THEN** the reported progress is completed Lessons divided by total Lessons across all members
