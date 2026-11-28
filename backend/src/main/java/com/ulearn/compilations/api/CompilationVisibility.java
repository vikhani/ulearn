package com.ulearn.compilations.api;

/**
 * Whether a Compilation's contents can be shared. Defaults to {@link #PRIVATE} so nothing is
 * exposed until the owner explicitly shares it (ADR-0002).
 */
public enum CompilationVisibility {
  PRIVATE,
  SHARED
}
