package com.ulearn.compilations.api;

import java.util.UUID;

/**
 * The compilations capability's owner-independent contents contract, used by sharing to resolve a
 * Compilation after it has validated a share token.
 */
public interface CompilationContents {

  /** Loads a Compilation's contents regardless of owner; a missing one is a 404. */
  CompilationContentsView getCompilationContents(UUID compilationId);
}
