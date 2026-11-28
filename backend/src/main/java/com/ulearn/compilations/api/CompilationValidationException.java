package com.ulearn.compilations.api;

/** Thrown when a Compilation request is invalid (missing title, unknown member, bad order). */
public class CompilationValidationException extends RuntimeException {

  public CompilationValidationException(String message) {
    super(message);
  }
}
