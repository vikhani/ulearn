package com.ulearn.compilations.api;

import java.util.UUID;

/** A member Course within a Compilation: its order and its own progress within the bundle. */
public record CompilationCourseView(
    UUID courseId,
    String name,
    int position,
    int lessonCount,
    int completedLessons,
    int totalLessons,
    Double progressPercent) {}
