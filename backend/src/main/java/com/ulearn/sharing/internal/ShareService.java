package com.ulearn.sharing.internal;

import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseContentsView;
import com.ulearn.catalog.api.CourseNotFoundException;
import com.ulearn.catalog.api.CourseVisibility;
import com.ulearn.catalog.api.CourseVisibilityChanged;
import com.ulearn.catalog.api.LessonView;
import com.ulearn.compilations.api.CompilationContents;
import com.ulearn.compilations.api.CompilationContentsView;
import com.ulearn.compilations.api.CompilationCourseContentsView;
import com.ulearn.compilations.api.CompilationNotFoundException;
import com.ulearn.compilations.api.CompilationVisibility;
import com.ulearn.compilations.api.CompilationVisibilityChanged;
import com.ulearn.compilations.api.CompilationsService;
import com.ulearn.config.SharingProperties;
import com.ulearn.sharing.api.DuplicateShareLinkException;
import com.ulearn.sharing.api.PublicCompilationCourseView;
import com.ulearn.sharing.api.PublicCompilationView;
import com.ulearn.sharing.api.PublicCourseView;
import com.ulearn.sharing.api.PublicLessonView;
import com.ulearn.sharing.api.PublicShareView;
import com.ulearn.sharing.api.ShareNotFoundException;
import com.ulearn.sharing.api.ShareResourceType;
import com.ulearn.sharing.api.ShareValidationException;
import com.ulearn.sharing.api.ShareView;
import com.ulearn.sharing.api.SharingService;
import com.ulearn.sharing.persistence.ShareEntity;
import com.ulearn.sharing.persistence.ShareRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates and revokes share links for the authenticated owner and resolves them anonymously. A
 * generated token is hashed before it touches the database; an optional owner-chosen slug is stored
 * in plaintext so it can resolve directly. Unknown, revoked, and private resources are all reported
 * as not found so a probe reveals nothing.
 */
@Service
class ShareService implements SharingService {

  private static final String SHARE_PATH = "/s/";

  private final ShareRepository shareRepository;
  private final CourseCatalog courseCatalog;
  private final CompilationsService compilationsService;
  private final CompilationContents compilationContents;
  private final CurrentUserProvider currentUserProvider;
  private final SharingProperties sharingProperties;

  ShareService(
      ShareRepository shareRepository,
      CourseCatalog courseCatalog,
      CompilationsService compilationsService,
      CompilationContents compilationContents,
      CurrentUserProvider currentUserProvider,
      SharingProperties sharingProperties) {
    this.shareRepository = shareRepository;
    this.courseCatalog = courseCatalog;
    this.compilationsService = compilationsService;
    this.compilationContents = compilationContents;
    this.currentUserProvider = currentUserProvider;
    this.sharingProperties = sharingProperties;
  }

  @Override
  @Transactional
  public ShareView createCourseShare(UUID courseId, String slug) {
    UUID ownerId = currentOwnerId();
    CourseContentsView course = courseCatalog.getCourseContents(courseId);
    requireCourseOwner(course, ownerId);
    courseCatalog.updateCourse(courseId, null, CourseVisibility.SHARED);
    return createShare(ShareResourceType.COURSE, courseId, ownerId, slug);
  }

  @Override
  @Transactional
  public ShareView createCompilationShare(UUID compilationId, String slug) {
    UUID ownerId = currentOwnerId();
    CompilationContentsView compilation = compilationContents.getCompilationContents(compilationId);
    requireCompilationOwner(compilation, ownerId);
    compilationsService.updateCompilation(compilationId, null, CompilationVisibility.SHARED);
    return createShare(ShareResourceType.COMPILATION, compilationId, ownerId, slug);
  }

  @Override
  @Transactional(readOnly = true)
  public List<ShareView> listCourseShares(UUID courseId) {
    courseCatalog.getCourse(courseId);
    return listShares(ShareResourceType.COURSE, courseId);
  }

  @Override
  @Transactional(readOnly = true)
  public List<ShareView> listCompilationShares(UUID compilationId) {
    compilationsService.getCompilation(compilationId);
    return listShares(ShareResourceType.COMPILATION, compilationId);
  }

  @Override
  @Transactional
  public void revokeShare(UUID shareId) {
    ShareEntity share =
        shareRepository
            .findByIdAndOwnerId(shareId, currentOwnerId())
            .filter(ShareEntity::isActive)
            .orElseThrow(() -> new ShareNotFoundException("Share not found"));
    share.revoke(Instant.now());
    shareRepository.save(share);
  }

  @Override
  @Transactional(readOnly = true)
  public PublicShareView getPublicShare(String link) {
    if (link == null || link.isBlank()) {
      throw new ShareNotFoundException("Share not found");
    }
    ShareEntity share =
        shareRepository
            .findBySlugIgnoreCaseAndRevokedAtIsNull(link)
            .or(() -> shareRepository.findByTokenHashAndRevokedAtIsNull(ShareTokens.hash(link)))
            .orElseThrow(() -> new ShareNotFoundException("Share not found"));
    return switch (share.getResourceType()) {
      case COURSE -> publicCourse(share.getResourceId());
      case COMPILATION -> publicCompilation(share.getResourceId());
    };
  }

  /**
   * A resource going private revokes every link, so switching back to shared does not revive them.
   */
  @EventListener
  void onCourseVisibilityChanged(CourseVisibilityChanged event) {
    if (!event.shared()) {
      revokeAll(ShareResourceType.COURSE, event.courseId());
    }
  }

  @EventListener
  void onCompilationVisibilityChanged(CompilationVisibilityChanged event) {
    if (!event.shared()) {
      revokeAll(ShareResourceType.COMPILATION, event.compilationId());
    }
  }

  private ShareView createShare(
      ShareResourceType type, UUID resourceId, UUID ownerId, String rawSlug) {
    String slug = resolveSlug(rawSlug);
    String token = ShareTokens.generate();
    ShareEntity share =
        saveShare(
            new ShareEntity(
                ShareTokens.hash(token), slug, type, resourceId, ownerId, Instant.now()));
    String link = slug != null ? slug : token;
    return new ShareView(
        share.getId(), type, resourceId, shareUrl(link), slug, share.getCreatedAt());
  }

  /** Flushes so a duplicate slug surfaces here and maps to 409 rather than an unhandled 500. */
  private ShareEntity saveShare(ShareEntity share) {
    try {
      return shareRepository.saveAndFlush(share);
    } catch (DataIntegrityViolationException ex) {
      throw new DuplicateShareLinkException("That share link is already taken");
    }
  }

  /** Validates and reserves an owner-chosen slug, or returns null to generate a token instead. */
  private String resolveSlug(String rawSlug) {
    String slug = ShareTokens.normalizeSlug(rawSlug);
    if (slug == null) {
      return null;
    }
    if (!ShareTokens.isValidSlug(slug)) {
      throw new ShareValidationException(
          "A share link must be 3-32 characters of letters, numbers, '-' or '_'");
    }
    if (shareRepository.existsBySlugIgnoreCaseAndRevokedAtIsNull(slug)) {
      throw new DuplicateShareLinkException("That share link is already taken");
    }
    return slug;
  }

  private String shareUrl(String link) {
    String path = SHARE_PATH + link;
    String base = sharingProperties.getUrlBase();
    return base == null || base.isBlank() ? path : base.replaceAll("/+$", "") + path;
  }

  private List<ShareView> listShares(ShareResourceType type, UUID resourceId) {
    return shareRepository
        .findByResourceTypeAndResourceIdAndRevokedAtIsNullOrderByCreatedAtDesc(type, resourceId)
        .stream()
        .map(share ->
            new ShareView(
                share.getId(),
                share.getResourceType(),
                share.getResourceId(),
                share.getSlug() == null ? null : shareUrl(share.getSlug()),
                share.getSlug(),
                share.getCreatedAt()))
        .toList();
  }

  private void revokeAll(ShareResourceType type, UUID resourceId) {
    List<ShareEntity> active =
        shareRepository.findByResourceTypeAndResourceIdAndRevokedAtIsNull(type, resourceId);
    if (active.isEmpty()) {
      return;
    }
    Instant now = Instant.now();
    active.forEach(share -> share.revoke(now));
    shareRepository.saveAll(active);
  }

  private PublicShareView publicCourse(UUID courseId) {
    try {
      CourseContentsView course = courseCatalog.getCourseContents(courseId);
      if (course.visibility() != CourseVisibility.SHARED) {
        throw new ShareNotFoundException("Share not found");
      }
      return new PublicShareView(ShareResourceType.COURSE, toPublicCourse(course), null);
    } catch (CourseNotFoundException ex) {
      throw new ShareNotFoundException("Share not found");
    }
  }

  private PublicShareView publicCompilation(UUID compilationId) {
    try {
      CompilationContentsView compilation =
          compilationContents.getCompilationContents(compilationId);
      if (compilation.visibility() != CompilationVisibility.SHARED) {
        throw new ShareNotFoundException("Share not found");
      }
      return new PublicShareView(
          ShareResourceType.COMPILATION, null, toPublicCompilation(compilation));
    } catch (CompilationNotFoundException ex) {
      throw new ShareNotFoundException("Share not found");
    }
  }

  private static PublicCourseView toPublicCourse(CourseContentsView course) {
    return new PublicCourseView(
        course.name(), course.playlistTitle(), toPublicLessons(course.lessons()));
  }

  private static PublicCompilationView toPublicCompilation(CompilationContentsView compilation) {
    return new PublicCompilationView(
        compilation.title(),
        compilation.courses().stream().map(ShareService::toPublicCompilationCourse).toList());
  }

  private static PublicCompilationCourseView toPublicCompilationCourse(
      CompilationCourseContentsView course) {
    return new PublicCompilationCourseView(
        course.name(), course.position(), course.lessonCount(), toPublicLessons(course.lessons()));
  }

  private static List<PublicLessonView> toPublicLessons(List<LessonView> lessons) {
    return lessons.stream()
        .map(lesson ->
            new PublicLessonView(
                lesson.position(),
                lesson.title(),
                lesson.durationSeconds(),
                lesson.available(),
                lesson.youtubeUrl()))
        .toList();
  }

  private static void requireCourseOwner(CourseContentsView course, UUID ownerId) {
    if (!course.ownerId().equals(ownerId)) {
      throw new CourseNotFoundException("Course not found");
    }
  }

  private static void requireCompilationOwner(CompilationContentsView compilation, UUID ownerId) {
    if (!compilation.ownerId().equals(ownerId)) {
      throw new CompilationNotFoundException("Compilation not found");
    }
  }

  private UUID currentOwnerId() {
    return currentUserProvider.currentUser().id();
  }
}
