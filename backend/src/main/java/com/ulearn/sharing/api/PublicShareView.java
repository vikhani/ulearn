package com.ulearn.sharing.api;

/**
 * The response for an anonymous share lookup: exactly one of {@code course} or {@code compilation}
 * is populated, matching {@code resourceType}.
 */
public record PublicShareView(
    ShareResourceType resourceType, PublicCourseView course, PublicCompilationView compilation) {}
