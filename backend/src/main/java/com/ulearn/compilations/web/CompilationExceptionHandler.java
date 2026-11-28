package com.ulearn.compilations.web;

import com.ulearn.compilations.api.CompilationNotFoundException;
import com.ulearn.compilations.api.CompilationValidationException;
import com.ulearn.compilations.api.DuplicateCompilationCourseException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Maps the compilations contract's exceptions to the standard {@code application/problem+json}
 * shape: invalid requests to 400, a duplicate member to 409, and a missing Compilation to 404. A
 * foreign or missing member Course is handled by the catalog's advice as a 404.
 */
@RestControllerAdvice
public class CompilationExceptionHandler {

  @ExceptionHandler(CompilationValidationException.class)
  ProblemDetail invalidCompilation(CompilationValidationException ex) {
    return problem(HttpStatus.BAD_REQUEST, "Invalid compilation request", ex.getMessage());
  }

  @ExceptionHandler(DuplicateCompilationCourseException.class)
  ProblemDetail duplicateCourse(DuplicateCompilationCourseException ex) {
    return problem(HttpStatus.CONFLICT, "Duplicate course", ex.getMessage());
  }

  @ExceptionHandler(CompilationNotFoundException.class)
  ProblemDetail compilationNotFound(CompilationNotFoundException ex) {
    return problem(HttpStatus.NOT_FOUND, "Compilation not found", ex.getMessage());
  }

  private static ProblemDetail problem(HttpStatus status, String title, String detail) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
    problem.setTitle(title);
    return problem;
  }
}
