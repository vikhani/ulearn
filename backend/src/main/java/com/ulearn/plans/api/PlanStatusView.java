package com.ulearn.plans.api;

/**
 * A Study Plan's derived schedule status. {@code requiredPacePerWeek} is the pace needed to finish
 * the remaining Lessons by the target date, {@code expectedLessons} is the completion the elapsed
 * portion of the plan expects, and {@code shortfallLessons} is how many Lessons behind schedule the
 * plan is (zero unless {@code status} is {@code BEHIND}).
 */
public record PlanStatusView(
    PlanStatus status,
    double requiredPacePerWeek,
    double expectedLessons,
    int completedLessons,
    int totalLessons,
    int shortfallLessons,
    long daysRemaining) {}
