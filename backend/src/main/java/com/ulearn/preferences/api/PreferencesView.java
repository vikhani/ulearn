package com.ulearn.preferences.api;

/** The authenticated owner's app preferences as returned by the preferences API. */
public record PreferencesView(Theme theme, DefaultCourseVisibility defaultCourseVisibility) {

  /** The values returned before the owner has saved any preferences. */
  public static PreferencesView defaults() {
    return new PreferencesView(Theme.LIGHT, DefaultCourseVisibility.PRIVATE);
  }
}
