package com.ulearn.accounts.api;

/** A validation failure in an account request, such as a rejected password change. */
public class AccountValidationException extends RuntimeException {

  public AccountValidationException(String message) {
    super(message);
  }
}
