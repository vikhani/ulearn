package com.ulearn.compilations.api;

/** Thrown when a Compilation is missing or owned by another identity (reported as 404). */
public class CompilationNotFoundException extends RuntimeException {

  public CompilationNotFoundException(String message) {
    super(message);
  }
}
