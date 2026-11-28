package com.ulearn.plans.api;

/** Thrown when a Course has no Study Plan. */
public class PlanNotFoundException extends RuntimeException {

  public PlanNotFoundException(String message) {
    super(message);
  }
}
