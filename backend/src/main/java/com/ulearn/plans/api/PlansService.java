package com.ulearn.plans.api;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * The plans capability's contract, scoped to the authenticated owner. Implementations derive the
 * owner from the authenticated principal (never from client input) and validate that the Course is
 * owned (ADR-0008). A Study Plan's status is derived on read from the progress capability, never
 * stored.
 */
public interface PlansService {

  /** Reads the Course's active Goal. */
  GoalView getGoal(UUID courseId);

  /** Creates or replaces the Course's active Goal (at most one per Course). */
  GoalView setGoal(
      UUID courseId, GoalTargetType targetType, LocalDate targetDate, Integer targetPercent);

  /** Clears the Course's active Goal if one exists. */
  void deleteGoal(UUID courseId);

  /** Lists the owner's Study Plans across their Courses. */
  List<PlanView> listPlans();

  /** Reads the Course's Study Plan with its derived status. */
  PlanView getPlan(UUID courseId);

  /** Creates or replaces the Course's Study Plan (at most one per Course). */
  PlanView createPlan(UUID courseId, LocalDate targetDate, int weeklyCommitment);

  /** Updates the Course's Study Plan; null fields are left unchanged. */
  PlanView updatePlan(UUID courseId, LocalDate targetDate, Integer weeklyCommitment);

  /** Deletes the Course's Study Plan if one exists. */
  void deletePlan(UUID courseId);
}
