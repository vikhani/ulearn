package com.ulearn.sharing.api;

/** Raised when an owner-supplied share slug is already in use (reported as 409). */
public class DuplicateShareLinkException extends RuntimeException {

  public DuplicateShareLinkException(String message) {
    super(message);
  }
}
