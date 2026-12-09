package com.ulearn.preferences.api;

/**
 * The preferences capability's contract, scoped to the authenticated owner. Readers get the stored
 * values or the documented defaults; the add-course path uses {@link #defaultCourseVisibility()} to
 * resolve the visibility for a Course added without an explicit value.
 */
public interface AppPreferences {

  /** Returns the owner's preferences, or the defaults when none have been saved. */
  PreferencesView getPreferences();

  /** Replaces the owner's preferences and returns the saved values. */
  PreferencesView updatePreferences(Theme theme, DefaultCourseVisibility defaultCourseVisibility);

  /** Returns the stored default course visibility, or {@link DefaultCourseVisibility#PRIVATE}. */
  DefaultCourseVisibility defaultCourseVisibility();
}
