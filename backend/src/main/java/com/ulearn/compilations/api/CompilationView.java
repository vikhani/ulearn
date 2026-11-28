package com.ulearn.compilations.api;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A Compilation as returned to its owner: its metadata, its ordered member Courses, and the
 * weighted progress aggregated across them.
 */
public record CompilationView(
    UUID id,
    String title,
    CompilationVisibility visibility,
    Instant createdAt,
    Instant updatedAt,
    List<CompilationCourseView> courses,
    CompilationProgressView progress) {}
