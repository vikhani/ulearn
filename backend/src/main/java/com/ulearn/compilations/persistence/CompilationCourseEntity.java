package com.ulearn.compilations.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A member Course of a Compilation at a given order. The Course is referenced by id (not a JPA
 * relation) to keep the compilations capability decoupled from the catalog capability.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "compilation_courses")
@IdClass(CompilationCourseId.class)
public class CompilationCourseEntity {

  @Id
  @Column(name = "compilation_id", nullable = false)
  private UUID compilationId;

  @Id
  @Column(name = "course_id", nullable = false)
  private UUID courseId;

  @Column(nullable = false)
  private int position;

  public CompilationCourseEntity(UUID compilationId, UUID courseId, int position) {
    this.compilationId = compilationId;
    this.courseId = courseId;
    this.position = position;
  }

  public void moveTo(int position) {
    this.position = position;
  }
}
