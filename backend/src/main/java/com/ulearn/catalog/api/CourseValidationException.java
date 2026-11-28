package com.ulearn.catalog.api;

/** Raised when a Course update carries no usable field or an empty name. */
public class CourseValidationException extends RuntimeException {

  public CourseValidationException(String message) {
    super(message);
  }
}
