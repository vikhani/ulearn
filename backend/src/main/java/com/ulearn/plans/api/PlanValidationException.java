package com.ulearn.plans.api;

/** Thrown when a Goal or Study Plan request carries an invalid target. */
public class PlanValidationException extends RuntimeException {

  public PlanValidationException(String message) {
    super(message);
  }
}
