package com.ulearn.sharing.api;

/** Raised when an owner-supplied share slug is malformed (charset, length, or a reserved word). */
public class ShareValidationException extends RuntimeException {

  public ShareValidationException(String message) {
    super(message);
  }
}
