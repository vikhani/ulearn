package com.ulearn.catalog.internal;

import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseContentsView;
import com.ulearn.catalog.api.CourseNotFoundException;
import com.ulearn.catalog.api.CourseValidationException;
import com.ulearn.catalog.api.CourseView;
import com.ulearn.catalog.api.CourseVisibility;
import com.ulearn.catalog.api.CourseVisibilityChanged;
import com.ulearn.catalog.api.DuplicateCourseException;
import com.ulearn.catalog.api.LessonView;
import com.ulearn.catalog.persistence.CourseEntity;
import com.ulearn.catalog.persistence.CourseRepository;
import com.ulearn.catalog.persistence.PlaylistEntity;
import com.ulearn.catalog.persistence.PlaylistLessonEntity;
import com.ulearn.catalog.persistence.PlaylistRepository;
import com.ulearn.catalog.youtube.PlaylistUrl;
import com.ulearn.preferences.api.AppPreferences;
import com.ulearn.preferences.api.DefaultCourseVisibility;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Implements the Course lifecycle for the authenticated owner. Reads and writes are scoped by the
 * owner's id in the query itself, so another identity's Course is indistinguishable from a missing
 * one. Operations that touch the YouTube API ({@link #addCourse}, {@link #resyncCourse}) resolve
 * the network call <em>before</em> opening a transaction, so a slow API never holds a database
 * connection.
 */
@Service
@RequiredArgsConstructor
class CourseService implements CourseCatalog {

  private final CourseRepository courseRepository;
  private final PlaylistRepository playlistRepository;
  private final PlaylistSnapshotService playlistSnapshotService;
  private final CurrentUserProvider currentUserProvider;
  private final AppPreferences appPreferences;
  private final ApplicationEventPublisher eventPublisher;
  private final TransactionTemplate transactionTemplate;

  @Override
  public CourseView addCourse(String sourceUrl, CourseVisibility visibility) {
    UUID ownerId = currentUserProvider.currentUser().id();
    CourseVisibility resolvedVisibility = resolveVisibility(visibility);
    String youtubePlaylistId = PlaylistUrl.extractPlaylistId(sourceUrl);
    rejectDuplicate(ownerId, youtubePlaylistId);

    // Resolve the playlist (possibly over the network) before opening a transaction.
    UUID playlistId = playlistSnapshotService.getOrCreateFresh(youtubePlaylistId).getId();

    return transactionTemplate.execute(status -> {
      PlaylistEntity playlist = playlistRepository.getReferenceById(playlistId);
      CourseEntity course =
          courseRepository.save(
              new CourseEntity(
                  ownerId, playlist, playlist.getTitle(), sourceUrl, resolvedVisibility));
      return toView(course, true);
    });
  }

  @Override
  @Transactional(readOnly = true)
  public List<CourseView> listCourses() {
    UUID ownerId = currentUserProvider.currentUser().id();
    return courseRepository.findByOwnerIdAndDeletedAtIsNullOrderByCreatedAtDesc(ownerId).stream()
        .map(course -> toView(course, false))
        .toList();
  }

  @Override
  @Transactional(readOnly = true, noRollbackFor = CourseNotFoundException.class)
  public CourseView getCourse(UUID courseId) {
    return toView(loadOwnedActiveCourse(courseId), true);
  }

  @Override
  @Transactional(readOnly = true, noRollbackFor = CourseNotFoundException.class)
  public CourseContentsView getCourseContents(UUID courseId) {
    CourseEntity course = loadActiveCourse(courseId);
    PlaylistEntity playlist = course.getPlaylist();
    List<LessonView> lessons =
        playlist.getLessons().stream().map(CourseService::toLessonView).toList();
    return new CourseContentsView(
        course.getId(),
        course.getOwnerId(),
        course.getName(),
        playlist.getTitle(),
        course.getVisibility(),
        lessons);
  }

  @Override
  @Transactional
  public CourseView updateCourse(UUID courseId, String name, CourseVisibility visibility) {
    if (name == null && visibility == null) {
      throw new CourseValidationException("A name or visibility is required");
    }
    CourseEntity course = loadOwnedActiveCourse(courseId);
    if (name != null) {
      String trimmed = name.trim();
      if (trimmed.isEmpty()) {
        throw new CourseValidationException("A name is required");
      }
      course.rename(trimmed);
    }
    boolean visibilityChanged = visibility != null && visibility != course.getVisibility();
    if (visibilityChanged) {
      course.setVisibility(visibility);
    }
    CourseEntity saved = courseRepository.save(course);
    if (visibilityChanged) {
      eventPublisher.publishEvent(
          new CourseVisibilityChanged(courseId, visibility == CourseVisibility.SHARED));
    }
    return toView(saved, true);
  }

  @Override
  @Transactional
  public void deleteCourse(UUID courseId) {
    CourseEntity course = loadOwnedActiveCourse(courseId);
    course.softDelete();
    courseRepository.save(course);
  }

  @Override
  public CourseView resyncCourse(UUID courseId) {
    UUID ownerId = currentUserProvider.currentUser().id();
    String youtubePlaylistId =
        transactionTemplate.execute(status ->
            loadOwnedActiveCourse(courseId, ownerId).getPlaylist().getYoutubePlaylistId());

    // Refresh the snapshot (network) outside any transaction, then rebuild the view.
    playlistSnapshotService.refresh(youtubePlaylistId);

    return transactionTemplate.execute(
        status -> toView(loadOwnedActiveCourse(courseId, ownerId), true));
  }

  /** An explicit request visibility wins; otherwise the owner's saved preference applies. */
  private CourseVisibility resolveVisibility(CourseVisibility requested) {
    if (requested != null) {
      return requested;
    }
    DefaultCourseVisibility preferred = appPreferences.defaultCourseVisibility();
    return CourseVisibility.valueOf(preferred.name());
  }

  private void rejectDuplicate(UUID ownerId, String youtubePlaylistId) {
    playlistRepository
        .findByYoutubePlaylistId(youtubePlaylistId)
        .filter(playlist ->
            courseRepository.existsByOwnerIdAndPlaylistIdAndDeletedAtIsNull(
                ownerId, playlist.getId()))
        .ifPresent(playlist -> {
          throw new DuplicateCourseException("This playlist is already in your courses");
        });
  }

  private CourseEntity loadOwnedActiveCourse(UUID courseId) {
    return loadOwnedActiveCourse(courseId, currentUserProvider.currentUser().id());
  }

  private CourseEntity loadOwnedActiveCourse(UUID courseId, UUID ownerId) {
    return courseRepository
        .findByIdAndOwnerIdAndDeletedAtIsNull(courseId, ownerId)
        .orElseThrow(() -> new CourseNotFoundException("Course not found"));
  }

  private CourseEntity loadActiveCourse(UUID courseId) {
    return courseRepository
        .findById(courseId)
        .filter(course -> !course.isDeleted())
        .orElseThrow(() -> new CourseNotFoundException("Course not found"));
  }

  private static CourseView toView(CourseEntity course, boolean includeLessons) {
    PlaylistEntity playlist = course.getPlaylist();
    int lessonCount = playlist.getLessons().size();
    List<LessonView> lessons =
        includeLessons
            ? playlist.getLessons().stream().map(CourseService::toLessonView).toList()
            : List.of();
    return new CourseView(
        course.getId(),
        course.getName(),
        course.getSourceUrl(),
        playlist.getYoutubePlaylistId(),
        playlist.getTitle(),
        lessonCount,
        lessonCount > 0,
        course.getVisibility(),
        course.getCreatedAt(),
        playlist.getLastSyncedAt(),
        lessons);
  }

  private static LessonView toLessonView(PlaylistLessonEntity lesson) {
    return new LessonView(
        lesson.getId(),
        lesson.getPosition(),
        lesson.getTitle(),
        lesson.getVideoId(),
        lesson.getDurationSeconds(),
        lesson.isAvailable(),
        LessonView.youtubeUrl(lesson.getVideoId()));
  }
}
