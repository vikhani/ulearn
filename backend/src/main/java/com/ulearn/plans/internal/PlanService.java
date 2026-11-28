package com.ulearn.plans.internal;

import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseView;
import com.ulearn.plans.api.GoalNotFoundException;
import com.ulearn.plans.api.GoalTargetType;
import com.ulearn.plans.api.GoalView;
import com.ulearn.plans.api.PlanNotFoundException;
import com.ulearn.plans.api.PlanStatusView;
import com.ulearn.plans.api.PlanValidationException;
import com.ulearn.plans.api.PlanView;
import com.ulearn.plans.api.PlansService;
import com.ulearn.plans.persistence.GoalEntity;
import com.ulearn.plans.persistence.GoalRepository;
import com.ulearn.plans.persistence.StudyPlanEntity;
import com.ulearn.plans.persistence.StudyPlanRepository;
import com.ulearn.progress.api.CourseProgressView;
import com.ulearn.progress.api.ProgressTracking;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Implements Goals and Study Plans for the authenticated owner. Every operation first loads the
 * Course through the catalog's owner-scoped contract, so a foreign or missing Course is
 * indistinguishable from a missing one. Plan status is derived on read from the progress capability
 * and never persisted.
 */
@Service
@RequiredArgsConstructor
class PlanService implements PlansService {

  private final GoalRepository goalRepository;
  private final StudyPlanRepository studyPlanRepository;
  private final CourseCatalog courseCatalog;
  private final ProgressTracking progressTracking;

  @Override
  @Transactional(readOnly = true)
  public GoalView getGoal(UUID courseId) {
    requireOwnedCourse(courseId);
    return goalRepository
        .findByCourseId(courseId)
        .map(PlanService::toView)
        .orElseThrow(() -> new GoalNotFoundException("Goal not found"));
  }

  @Override
  @Transactional
  public GoalView setGoal(
      UUID courseId, GoalTargetType targetType, LocalDate targetDate, Integer targetPercent) {
    requireOwnedCourse(courseId);
    validateGoal(targetType, targetDate, targetPercent);
    GoalEntity goal =
        goalRepository.findByCourseId(courseId).orElseGet(() -> new GoalEntity(courseId));
    goal.update(targetType, targetDate, targetPercent);
    return toView(goalRepository.save(goal));
  }

  @Override
  @Transactional
  public void deleteGoal(UUID courseId) {
    requireOwnedCourse(courseId);
    goalRepository.deleteByCourseId(courseId);
  }

  @Override
  @Transactional(readOnly = true)
  public List<PlanView> listPlans() {
    List<UUID> courseIds = courseCatalog.listCourses().stream().map(CourseView::id).toList();
    if (courseIds.isEmpty()) {
      return List.of();
    }
    return studyPlanRepository.findByCourseIdIn(courseIds).stream().map(this::toView).toList();
  }

  @Override
  @Transactional(readOnly = true)
  public PlanView getPlan(UUID courseId) {
    requireOwnedCourse(courseId);
    return toView(loadPlan(courseId));
  }

  @Override
  @Transactional
  public PlanView createPlan(UUID courseId, LocalDate targetDate, int weeklyCommitment) {
    requireOwnedCourse(courseId);
    LocalDate startDate = LocalDate.now();
    validatePlan(targetDate, weeklyCommitment, startDate);
    StudyPlanEntity plan = studyPlanRepository.findByCourseId(courseId).orElse(null);
    if (plan == null) {
      plan = new StudyPlanEntity(courseId, targetDate, weeklyCommitment, startDate);
    } else {
      plan.replace(targetDate, weeklyCommitment, startDate);
    }
    return toView(studyPlanRepository.save(plan));
  }

  @Override
  @Transactional
  public PlanView updatePlan(UUID courseId, LocalDate targetDate, Integer weeklyCommitment) {
    requireOwnedCourse(courseId);
    StudyPlanEntity plan = loadPlan(courseId);
    plan.update(targetDate, weeklyCommitment);
    validatePlan(plan.getTargetDate(), plan.getWeeklyCommitment(), plan.getStartDate());
    return toView(studyPlanRepository.save(plan));
  }

  @Override
  @Transactional
  public void deletePlan(UUID courseId) {
    requireOwnedCourse(courseId);
    studyPlanRepository.findByCourseId(courseId).ifPresent(studyPlanRepository::delete);
  }

  private void requireOwnedCourse(UUID courseId) {
    // Throws CourseNotFoundException (404) when the Course is missing, soft-deleted, or foreign.
    courseCatalog.getCourse(courseId);
  }

  private StudyPlanEntity loadPlan(UUID courseId) {
    return studyPlanRepository
        .findByCourseId(courseId)
        .orElseThrow(() -> new PlanNotFoundException("Plan not found"));
  }

  private PlanView toView(StudyPlanEntity plan) {
    CourseProgressView progress = progressTracking.getCourseProgress(plan.getCourseId());
    PlanStatusView status =
        PlanStatusCalculator.compute(
            plan.getStartDate(),
            plan.getTargetDate(),
            LocalDate.now(),
            progress.completedLessons(),
            progress.totalLessons());
    return new PlanView(
        plan.getId(),
        plan.getCourseId(),
        plan.getTargetDate(),
        plan.getWeeklyCommitment(),
        plan.getStartDate(),
        plan.getCreatedAt(),
        plan.getUpdatedAt(),
        status);
  }

  private static GoalView toView(GoalEntity goal) {
    return new GoalView(
        goal.getId(),
        goal.getCourseId(),
        goal.getTargetType(),
        goal.getTargetDate(),
        goal.getTargetPercent(),
        goal.getCreatedAt(),
        goal.getUpdatedAt());
  }

  private static void validateGoal(
      GoalTargetType targetType, LocalDate targetDate, Integer targetPercent) {
    if (targetType == null) {
      throw new PlanValidationException("targetType is required");
    }
    if (targetType == GoalTargetType.DATE) {
      if (targetDate == null) {
        throw new PlanValidationException("A target date is required for a date goal");
      }
      if (targetDate.isBefore(LocalDate.now())) {
        throw new PlanValidationException("The target date must not be in the past");
      }
      return;
    }
    if (targetPercent == null) {
      throw new PlanValidationException("A target percentage is required for a percentage goal");
    }
    if (targetPercent < 0 || targetPercent > 100) {
      throw new PlanValidationException("The target percentage must be between 0 and 100");
    }
  }

  private static void validatePlan(
      LocalDate targetDate, int weeklyCommitment, LocalDate startDate) {
    if (targetDate == null) {
      throw new PlanValidationException("A target date is required");
    }
    if (!targetDate.isAfter(startDate)) {
      throw new PlanValidationException("The target date must be after the plan start");
    }
    if (weeklyCommitment < 1) {
      throw new PlanValidationException(
          "The weekly commitment must be at least one lesson per week");
    }
  }
}
