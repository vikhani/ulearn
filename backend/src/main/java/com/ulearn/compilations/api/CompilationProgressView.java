package com.ulearn.compilations.api;

/**
 * A Compilation's weighted progress: completed lessons divided by total lessons across all member
 * Courses, so larger Courses weigh proportionally. {@code progressPercent} is {@code null} when the
 * members have no lessons, where progress is undefined rather than 100 percent.
 */
public record CompilationProgressView(
    Double progressPercent, int completedLessons, int totalLessons) {}
