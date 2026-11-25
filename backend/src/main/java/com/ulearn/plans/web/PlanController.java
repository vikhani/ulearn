package com.ulearn.plans.web;

import com.ulearn.plans.api.GoalTargetType;
import com.ulearn.plans.api.GoalView;
import com.ulearn.plans.api.PlanView;
import com.ulearn.plans.api.PlansService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Goals and Study Plans for the authenticated owner. Course-scoped paths let the plans capability
 * validate the Course against the owner; requests carry no user id (ADR-0008).
 */
@RestController
@RequiredArgsConstructor
public class PlanController {

  private final PlansService plansService;

  @GetMapping("/api/courses/{courseId}/goal")
  GoalView getGoal(@PathVariable UUID courseId) {
    return plansService.getGoal(courseId);
  }

  @PutMapping("/api/courses/{courseId}/goal")
  GoalView setGoal(@PathVariable UUID courseId, @Valid @RequestBody GoalRequest request) {
    return plansService.setGoal(
        courseId, request.targetType(), request.targetDate(), request.targetPercent());
  }

  @DeleteMapping("/api/courses/{courseId}/goal")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteGoal(@PathVariable UUID courseId) {
    plansService.deleteGoal(courseId);
  }

  @GetMapping("/api/plans")
  List<PlanView> listPlans() {
    return plansService.listPlans();
  }

  @GetMapping("/api/courses/{courseId}/plan")
  PlanView getPlan(@PathVariable UUID courseId) {
    return plansService.getPlan(courseId);
  }

  @PostMapping("/api/courses/{courseId}/plan")
  @ResponseStatus(HttpStatus.CREATED)
  PlanView createPlan(@PathVariable UUID courseId, @Valid @RequestBody CreatePlanRequest request) {
    return plansService.createPlan(courseId, request.targetDate(), request.weeklyCommitment());
  }

  @PatchMapping("/api/courses/{courseId}/plan")
  PlanView updatePlan(@PathVariable UUID courseId, @Valid @RequestBody UpdatePlanRequest request) {
    return plansService.updatePlan(courseId, request.targetDate(), request.weeklyCommitment());
  }

  @DeleteMapping("/api/courses/{courseId}/plan")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePlan(@PathVariable UUID courseId) {
    plansService.deletePlan(courseId);
  }

  public record GoalRequest(
      @NotNull(message = "targetType is required") GoalTargetType targetType,
      LocalDate targetDate,
      Integer targetPercent) {}

  public record CreatePlanRequest(
      @NotNull(message = "targetDate is required") LocalDate targetDate,
      @NotNull(message = "weeklyCommitment is required") Integer weeklyCommitment) {}

  public record UpdatePlanRequest(LocalDate targetDate, Integer weeklyCommitment) {}
}
