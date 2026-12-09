package com.ulearn.compilations.internal;

import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseContentsView;
import com.ulearn.catalog.api.CourseNotFoundException;
import com.ulearn.compilations.api.CompilationContents;
import com.ulearn.compilations.api.CompilationContentsView;
import com.ulearn.compilations.api.CompilationCourseContentsView;
import com.ulearn.compilations.api.CompilationNotFoundException;
import com.ulearn.compilations.persistence.CompilationCourseEntity;
import com.ulearn.compilations.persistence.CompilationCourseRepository;
import com.ulearn.compilations.persistence.CompilationEntity;
import com.ulearn.compilations.persistence.CompilationRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Resolves a Compilation's contents without an owner scope, for capabilities that have already
 * authorized access (sharing). Member lessons come from the catalog's owner-independent contents.
 */
@Service
@RequiredArgsConstructor
class CompilationContentsService implements CompilationContents {

  private final CompilationRepository compilationRepository;
  private final CompilationCourseRepository compilationCourseRepository;
  private final CourseCatalog courseCatalog;

  @Override
  @Transactional(readOnly = true)
  public CompilationContentsView getCompilationContents(UUID compilationId) {
    CompilationEntity compilation =
        compilationRepository
            .findById(compilationId)
            .orElseThrow(() -> new CompilationNotFoundException("Compilation not found"));
    List<CompilationCourseEntity> members =
        compilationCourseRepository.findByCompilationIdOrderByPositionAsc(compilationId);
    List<CompilationCourseContentsView> courses = new ArrayList<>();
    for (CompilationCourseEntity member : members) {
      try {
        courses.add(toCourseContents(member, courses.size()));
      } catch (CourseNotFoundException hidden) {
        // A soft-deleted member resolves as hidden, so a shared compilation never dangles
        // (ADR-0006).
      }
    }
    return new CompilationContentsView(
        compilation.getId(),
        compilation.getOwnerId(),
        compilation.getTitle(),
        compilation.getVisibility(),
        courses);
  }

  private CompilationCourseContentsView toCourseContents(
      CompilationCourseEntity member, int position) {
    CourseContentsView course = courseCatalog.getCourseContents(member.getCourseId());
    return new CompilationCourseContentsView(
        course.id(), course.name(), position, course.lessons().size(), course.lessons());
  }
}
