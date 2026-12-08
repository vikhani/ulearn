package com.ulearn.sharing.web;

import com.ulearn.sharing.api.DuplicateShareLinkException;
import com.ulearn.sharing.api.ShareNotFoundException;
import com.ulearn.sharing.api.ShareValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Maps the sharing contract to the standard {@code application/problem+json} shape: a malformed
 * slug to 400, a taken slug to 409, and an unknown, revoked, or private share to a plain 404 so no
 * resource contents leak. A foreign resource being shared or revoked is handled by the owning
 * capability's advice as a 404.
 */
@RestControllerAdvice
public class SharingExceptionHandler {

  @ExceptionHandler(ShareValidationException.class)
  ProblemDetail invalidShare(ShareValidationException ex) {
    return problem(HttpStatus.BAD_REQUEST, "Invalid share link", ex.getMessage());
  }

  @ExceptionHandler(DuplicateShareLinkException.class)
  ProblemDetail duplicateShare(DuplicateShareLinkException ex) {
    return problem(HttpStatus.CONFLICT, "Share link taken", ex.getMessage());
  }

  @ExceptionHandler(ShareNotFoundException.class)
  ProblemDetail shareNotFound(ShareNotFoundException ex) {
    return problem(HttpStatus.NOT_FOUND, "Share not found", ex.getMessage());
  }

  private static ProblemDetail problem(HttpStatus status, String title, String detail) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
    problem.setTitle(title);
    return problem;
  }
}
