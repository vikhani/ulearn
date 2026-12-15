package com.ulearn.preferences.api;

/**
 * The app-wide colour theme. {@link #SYSTEM} follows the operating system's {@code
 * prefers-color-scheme} setting; the app resolves it before applying the theme.
 */
public enum Theme {
  LIGHT,
  DARK,
  SYSTEM
}
