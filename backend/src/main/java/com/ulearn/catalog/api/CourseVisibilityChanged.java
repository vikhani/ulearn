package com.ulearn.catalog.api;

import java.util.UUID;

/** Published when a Course moves between private and shared; listeners may revoke share links. */
public record CourseVisibilityChanged(UUID courseId, boolean shared) {}
