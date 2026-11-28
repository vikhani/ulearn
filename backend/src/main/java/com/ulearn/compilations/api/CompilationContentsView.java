package com.ulearn.compilations.api;

import java.util.List;
import java.util.UUID;

/**
 * The owner-independent contents of a Compilation: its title, visibility, and ordered members with
 * their lessons. It carries the owner id so a capability can check ownership; no progress is part
 * of these contents.
 */
public record CompilationContentsView(
    UUID id,
    UUID ownerId,
    String title,
    CompilationVisibility visibility,
    List<CompilationCourseContentsView> courses) {}
