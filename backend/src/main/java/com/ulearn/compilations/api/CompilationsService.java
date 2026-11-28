package com.ulearn.compilations.api;

import java.util.List;
import java.util.UUID;

/**
 * The compilations capability's contract, scoped to the authenticated owner. Implementations derive
 * the owner from the authenticated principal (never from client input), validate that every member
 * Course is owned through the catalog contract, and compute weighted progress on read through the
 * progress contract.
 */
public interface CompilationsService {

  /** Lists the owner's Compilations, newest first. */
  List<CompilationView> listCompilations();

  /** Reads one owned Compilation with its ordered members and weighted progress. */
  CompilationView getCompilation(UUID compilationId);

  /** Creates a Compilation owned by the current user. */
  CompilationView createCompilation(String title);

  /**
   * Renames and/or changes the visibility of an owned Compilation; null fields are left unchanged.
   */
  CompilationView updateCompilation(
      UUID compilationId, String title, CompilationVisibility visibility);

  /** Deletes an owned Compilation; its member Courses are left intact. */
  void deleteCompilation(UUID compilationId);

  /** Appends an owned Course to the Compilation. */
  CompilationView addCourse(UUID compilationId, UUID courseId);

  /** Removes a member Course from the Compilation. */
  CompilationView removeCourse(UUID compilationId, UUID courseId);

  /** Reorders the Compilation's members to the given course order. */
  CompilationView reorderCourses(UUID compilationId, List<UUID> courseIds);
}
