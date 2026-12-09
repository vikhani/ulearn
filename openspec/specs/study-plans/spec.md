# Study Plans Specification

## Purpose

Let a user set a Goal and a time-bound Study Plan for a Course and see plan-versus-actual progress (ADR-0003).

## Requirements

### Requirement: Goals and Study Plans

The system SHALL let the owner set at most one active Goal and one Study Plan (a target date plus a weekly commitment) per Course, deriving the required pace and rejecting invalid targets.

#### Scenario: Set a Goal and create a Study Plan
- **WHEN** the owner sets a Goal and creates a Study Plan for a Course
- **THEN** the system stores them and reports the derived required pace

### Requirement: Plan-versus-actual status

The system SHALL report each active Study Plan as on track, ahead, behind (with the shortfall), or completed, based on actual progress against the elapsed portion of the plan.

#### Scenario: FLOW-5 — plan status follows actual progress
- **WHEN** the owner's actual progress lags or leads the expected progress
- **THEN** the system reports the plan as behind, on track, or ahead accordingly, and complete when the target is reached
