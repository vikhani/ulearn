package com.ulearn.preferences.api;

/**
 * The visibility applied to a Course the owner adds without an explicit visibility. It mirrors the
 * catalog's {@code CourseVisibility} values without importing the catalog, keeping the preference a
 * standalone concern (the catalog maps it onto its own enum).
 */
public enum DefaultCourseVisibility {
  PRIVATE,
  SHARED
}
