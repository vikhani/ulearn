package com.ulearn.plans.web;

import com.ulearn.plans.api.GoalNotFoundException;
import com.ulearn.plans.api.PlanNotFoundException;
import com.ulearn.plans.api.PlanValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Maps the plans contract's exceptions to the standard {@code application/problem+json} shape:
 * invalid targets to 400 and a missing Goal or Study Plan to 404. A foreign or missing Course is
 * handled by the catalog's advice as a 404.
 */
@RestControllerAdvice
public class PlanExceptionHandler {

  @ExceptionHandler(PlanValidationException.class)
  ProblemDetail invalidPlan(PlanValidationException ex) {
    return problem(HttpStatus.BAD_REQUEST, "Invalid plan request", ex.getMessage());
  }

  @ExceptionHandler(GoalNotFoundException.class)
  ProblemDetail goalNotFound(GoalNotFoundException ex) {
    return problem(HttpStatus.NOT_FOUND, "Goal not found", ex.getMessage());
  }

  @ExceptionHandler(PlanNotFoundException.class)
  ProblemDetail planNotFound(PlanNotFoundException ex) {
    return problem(HttpStatus.NOT_FOUND, "Plan not found", ex.getMessage());
  }

  private static ProblemDetail problem(HttpStatus status, String title, String detail) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
    problem.setTitle(title);
    return problem;
  }
}
