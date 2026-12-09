package com.ulearn.accounts.web;

import com.ulearn.accounts.api.AccountNotFoundException;
import com.ulearn.accounts.api.AccountValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Maps the accounts contract's exceptions to the standard {@code application/problem+json} shape.
 */
@RestControllerAdvice
public class AccountExceptionHandler {

  @ExceptionHandler(AccountValidationException.class)
  ProblemDetail accountValidation(AccountValidationException ex) {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    problem.setTitle("Validation failed");
    return problem;
  }

  @ExceptionHandler(AccountNotFoundException.class)
  ProblemDetail accountNotFound(AccountNotFoundException ex) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    problem.setTitle("Account not found");
    return problem;
  }
}
