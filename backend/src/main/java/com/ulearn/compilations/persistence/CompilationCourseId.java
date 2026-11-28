package com.ulearn.compilations.persistence;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

/**
 * Composite primary key for a Compilation membership row: {@code (compilation_id, course_id)}. It
 * also enforces that a Course appears at most once per Compilation.
 */
public class CompilationCourseId implements Serializable {

  private static final long serialVersionUID = 1L;

  private UUID compilationId;
  private UUID courseId;

  public CompilationCourseId() {}

  public CompilationCourseId(UUID compilationId, UUID courseId) {
    this.compilationId = compilationId;
    this.courseId = courseId;
  }

  @Override
  public boolean equals(Object other) {
    if (this == other) {
      return true;
    }
    if (!(other instanceof CompilationCourseId that)) {
      return false;
    }
    return Objects.equals(compilationId, that.compilationId)
        && Objects.equals(courseId, that.courseId);
  }

  @Override
  public int hashCode() {
    return Objects.hash(compilationId, courseId);
  }
}
