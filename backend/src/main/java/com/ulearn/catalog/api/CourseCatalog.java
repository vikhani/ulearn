package com.ulearn.catalog.api;

import java.util.List;
import java.util.UUID;

/**
 * The catalog capability's contract, scoped to the authenticated owner. Implementations derive the
 * owner from the authenticated principal (never from client input) and enforce ownership on every
 * course-specific operation (ADR-0008).
 */
public interface CourseCatalog {

  /**
   * Adds a Course from a YouTube playlist URL, reusing an existing Playlist snapshot when possible.
   * A null {@code visibility} falls back to the owner's default course visibility preference.
   */
  CourseView addCourse(String sourceUrl, CourseVisibility visibility);

  /** Lists the authenticated owner's active Courses, newest first. */
  List<CourseView> listCourses();

  /** Loads one owned Course with its ordered lessons. */
  CourseView getCourse(UUID courseId);

  /**
   * Loads a Course's contents regardless of owner. Callers must authorize access first; sharing
   * uses it after resolving a share token, and the compilations capability uses it for members.
   */
  CourseContentsView getCourseContents(UUID courseId);

  /**
   * Renames and/or changes the visibility of an owned Course; null fields are left unchanged.
   * Changing the visibility publishes a {@link CourseVisibilityChanged} event.
   */
  CourseView updateCourse(UUID courseId, String name, CourseVisibility visibility);

  /** Soft-deletes an owned Course; it is hidden but its references stay intact. */
  void deleteCourse(UUID courseId);

  /** Re-syncs an owned Course against its source playlist. */
  CourseView resyncCourse(UUID courseId);
}
