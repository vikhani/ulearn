package com.ulearn.plans.api;

/** Thrown when a Course has no active Goal. */
public class GoalNotFoundException extends RuntimeException {

  public GoalNotFoundException(String message) {
    super(message);
  }
}
