package com.ulearn.compilations.api;

/** Thrown when a Course already present in a Compilation is added again (reported as 409). */
public class DuplicateCompilationCourseException extends RuntimeException {

  public DuplicateCompilationCourseException(String message) {
    super(message);
  }
}
