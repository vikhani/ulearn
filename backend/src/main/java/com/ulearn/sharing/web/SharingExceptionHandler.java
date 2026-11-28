package com.ulearn.sharing.web;

import com.ulearn.sharing.api.ShareNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Maps an unknown, revoked, or private share to a plain 404 so no resource contents leak. A foreign
 * resource being shared or revoked is handled by the owning capability's advice as a 404.
 */
@RestControllerAdvice
public class SharingExceptionHandler {

  @ExceptionHandler(ShareNotFoundException.class)
  ProblemDetail shareNotFound(ShareNotFoundException ex) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    problem.setTitle("Share not found");
    return problem;
  }
}
