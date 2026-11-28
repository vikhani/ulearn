package com.ulearn.catalog.api;

import java.util.List;
import java.util.UUID;

/**
 * The owner-independent contents of a Course, used by capabilities that resolve a shared resource
 * after authorizing access themselves. It carries the owner id so a capability can check ownership
 * and the visibility so it can refuse a private resource; neither is exposed in a public view.
 */
public record CourseContentsView(
    UUID id,
    UUID ownerId,
    String name,
    String playlistTitle,
    CourseVisibility visibility,
    List<LessonView> lessons) {}
