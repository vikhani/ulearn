package com.ulearn.compilations.internal;

import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseView;
import com.ulearn.compilations.api.CompilationCourseView;
import com.ulearn.compilations.api.CompilationNotFoundException;
import com.ulearn.compilations.api.CompilationProgressView;
import com.ulearn.compilations.api.CompilationValidationException;
import com.ulearn.compilations.api.CompilationView;
import com.ulearn.compilations.api.CompilationVisibility;
import com.ulearn.compilations.api.CompilationVisibilityChanged;
import com.ulearn.compilations.api.CompilationsService;
import com.ulearn.compilations.api.DuplicateCompilationCourseException;
import com.ulearn.compilations.persistence.CompilationCourseEntity;
import com.ulearn.compilations.persistence.CompilationCourseRepository;
import com.ulearn.compilations.persistence.CompilationEntity;
import com.ulearn.compilations.persistence.CompilationRepository;
import com.ulearn.progress.api.CourseProgressView;
import com.ulearn.progress.api.ProgressTracking;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Implements Compilations for the authenticated owner. Membership writes verify each Course through
 * the catalog's owner-scoped contract, so a foreign or missing Course is indistinguishable from a
 * missing one. Weighted progress is derived on read from the progress contract and never persisted.
 */
@Service
@RequiredArgsConstructor
class CompilationService implements CompilationsService {

  private final CompilationRepository compilationRepository;
  private final CompilationCourseRepository compilationCourseRepository;
  private final CourseCatalog courseCatalog;
  private final ProgressTracking progressTracking;
  private final CurrentUserProvider currentUserProvider;
  private final ApplicationEventPublisher eventPublisher;

  @Override
  @Transactional(readOnly = true)
  public List<CompilationView> listCompilations() {
    UUID ownerId = currentUserProvider.currentUser().id();
    return compilationRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
        .map(this::toView)
        .toList();
  }

  @Override
  @Transactional(readOnly = true)
  public CompilationView getCompilation(UUID compilationId) {
    return toView(loadOwnedCompilation(compilationId));
  }

  @Override
  @Transactional
  public CompilationView createCompilation(String title) {
    String validatedTitle = validateTitle(title);
    CompilationEntity compilation =
        compilationRepository.save(new CompilationEntity(currentOwnerId(), validatedTitle));
    return toView(compilation);
  }

  @Override
  @Transactional
  public CompilationView updateCompilation(
      UUID compilationId, String title, CompilationVisibility visibility) {
    CompilationEntity compilation = loadOwnedCompilation(compilationId);
    if (title != null) {
      compilation.rename(validateTitle(title));
    }
    boolean visibilityChanged = visibility != null && visibility != compilation.getVisibility();
    if (visibilityChanged) {
      compilation.setVisibility(visibility);
    }
    CompilationEntity saved = compilationRepository.save(compilation);
    if (visibilityChanged) {
      eventPublisher.publishEvent(
          new CompilationVisibilityChanged(
              compilationId, visibility == CompilationVisibility.SHARED));
    }
    return toView(saved);
  }

  @Override
  @Transactional
  public void deleteCompilation(UUID compilationId) {
    CompilationEntity compilation = loadOwnedCompilation(compilationId);
    compilationCourseRepository.deleteByCompilationId(compilation.getId());
    compilationRepository.delete(compilation);
  }

  @Override
  @Transactional
  public CompilationView addCourse(UUID compilationId, UUID courseId) {
    final CompilationEntity compilation = loadOwnedCompilation(compilationId);
    // Validates ownership through the catalog contract; a foreign or missing Course is a 404.
    courseCatalog.getCourse(courseId);
    if (compilationCourseRepository
        .findByCompilationIdAndCourseId(compilationId, courseId)
        .isPresent()) {
      throw new DuplicateCompilationCourseException("This course is already in the compilation");
    }
    List<CompilationCourseEntity> members =
        compilationCourseRepository.findByCompilationIdOrderByPositionAsc(compilationId);
    int nextPosition = members.isEmpty() ? 0 : members.get(members.size() - 1).getPosition() + 1;
    compilationCourseRepository.save(
        new CompilationCourseEntity(compilationId, courseId, nextPosition));
    return toView(compilation);
  }

  @Override
  @Transactional
  public CompilationView removeCourse(UUID compilationId, UUID courseId) {
    final CompilationEntity compilation = loadOwnedCompilation(compilationId);
    if (compilationCourseRepository
        .findByCompilationIdAndCourseId(compilationId, courseId)
        .isEmpty()) {
      throw new CompilationValidationException("This course is not in the compilation");
    }
    compilationCourseRepository.deleteByCompilationIdAndCourseId(compilationId, courseId);
    reindex(compilationId);
    return toView(compilation);
  }

  @Override
  @Transactional
  public CompilationView reorderCourses(UUID compilationId, List<UUID> courseIds) {
    final CompilationEntity compilation = loadOwnedCompilation(compilationId);
    List<CompilationCourseEntity> members =
        compilationCourseRepository.findByCompilationIdOrderByPositionAsc(compilationId);
    validateReorder(members, courseIds);
    Map<UUID, CompilationCourseEntity> byCourse =
        members.stream()
            .collect(Collectors.toMap(CompilationCourseEntity::getCourseId, Function.identity()));
    for (int index = 0; index < courseIds.size(); index++) {
      byCourse.get(courseIds.get(index)).moveTo(index);
    }
    compilationCourseRepository.saveAll(members);
    return toView(compilation);
  }

  private void reindex(UUID compilationId) {
    List<CompilationCourseEntity> members =
        compilationCourseRepository.findByCompilationIdOrderByPositionAsc(compilationId);
    for (int index = 0; index < members.size(); index++) {
      members.get(index).moveTo(index);
    }
    compilationCourseRepository.saveAll(members);
  }

  private static void validateReorder(List<CompilationCourseEntity> members, List<UUID> courseIds) {
    if (courseIds == null) {
      throw new CompilationValidationException("A course order is required");
    }
    Set<UUID> current =
        members.stream().map(CompilationCourseEntity::getCourseId).collect(Collectors.toSet());
    if (new HashSet<>(courseIds).size() != courseIds.size()
        || !current.equals(new HashSet<>(courseIds))) {
      throw new CompilationValidationException(
          "The course order must list every member exactly once");
    }
  }

  private static String validateTitle(String title) {
    if (title == null || title.isBlank()) {
      throw new CompilationValidationException("A title is required");
    }
    return title.trim();
  }

  private UUID currentOwnerId() {
    return currentUserProvider.currentUser().id();
  }

  private CompilationEntity loadOwnedCompilation(UUID compilationId) {
    return compilationRepository
        .findByIdAndOwnerId(compilationId, currentOwnerId())
        .orElseThrow(() -> new CompilationNotFoundException("Compilation not found"));
  }

  private CompilationView toView(CompilationEntity compilation) {
    List<CompilationCourseEntity> members =
        compilationCourseRepository.findByCompilationIdOrderByPositionAsc(compilation.getId());
    List<CompilationCourseView> courses = new ArrayList<>();
    int completedLessons = 0;
    int totalLessons = 0;
    for (CompilationCourseEntity member : members) {
      CourseView course = courseCatalog.getCourse(member.getCourseId());
      CourseProgressView progress = progressTracking.getCourseProgress(member.getCourseId());
      completedLessons += progress.completedLessons();
      totalLessons += progress.totalLessons();
      courses.add(
          new CompilationCourseView(
              course.id(),
              course.name(),
              member.getPosition(),
              course.lessonCount(),
              progress.completedLessons(),
              progress.totalLessons(),
              progress.progressPercent()));
    }
    Double progressPercent = totalLessons == 0 ? null : (completedLessons * 100.0) / totalLessons;
    return new CompilationView(
        compilation.getId(),
        compilation.getTitle(),
        compilation.getVisibility(),
        compilation.getCreatedAt(),
        compilation.getUpdatedAt(),
        courses,
        new CompilationProgressView(progressPercent, completedLessons, totalLessons));
  }
}
