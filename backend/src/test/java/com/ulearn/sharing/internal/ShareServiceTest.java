package com.ulearn.sharing.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.ulearn.accounts.api.AuthenticatedUser;
import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.catalog.api.CourseCatalog;
import com.ulearn.catalog.api.CourseContentsView;
import com.ulearn.catalog.api.CourseVisibility;
import com.ulearn.compilations.api.CompilationContents;
import com.ulearn.compilations.api.CompilationsService;
import com.ulearn.config.SharingProperties;
import com.ulearn.sharing.api.DuplicateShareLinkException;
import com.ulearn.sharing.api.PublicShareView;
import com.ulearn.sharing.api.ShareNotFoundException;
import com.ulearn.sharing.api.ShareResourceType;
import com.ulearn.sharing.api.ShareValidationException;
import com.ulearn.sharing.api.ShareView;
import com.ulearn.sharing.persistence.ShareEntity;
import com.ulearn.sharing.persistence.ShareRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** URL construction, slug rules, and slug/token resolution, which integration tests skip. */
class ShareServiceTest {
  private final ShareRepository shareRepository = mock(ShareRepository.class);
  private final CourseCatalog courseCatalog = mock(CourseCatalog.class);
  private final CompilationsService compilationsService = mock(CompilationsService.class);
  private final CompilationContents compilationContents = mock(CompilationContents.class);
  private final CurrentUserProvider currentUserProvider = mock(CurrentUserProvider.class);
  private final UUID ownerId = UUID.randomUUID();

  private ShareService service(String urlBase) {
    SharingProperties properties = new SharingProperties();
    properties.setUrlBase(urlBase);
    return new ShareService(
        shareRepository,
        courseCatalog,
        compilationsService,
        compilationContents,
        currentUserProvider,
        properties);
  }

  private CourseContentsView course(UUID courseId, CourseVisibility visibility) {
    return new CourseContentsView(courseId, ownerId, "Course", "Playlist", visibility, List.of());
  }

  private void stubOwnedCourse(UUID courseId) {
    when(currentUserProvider.currentUser()).thenReturn(new AuthenticatedUser(ownerId, "owner"));
    when(courseCatalog.getCourseContents(courseId))
        .thenReturn(course(courseId, CourseVisibility.PRIVATE));
    when(shareRepository.saveAndFlush(any(ShareEntity.class)))
        .thenAnswer(inv -> inv.getArgument(0));
  }

  @Test
  void buildsAnAbsoluteUrlWhenBaseIsConfigured() {
    UUID courseId = UUID.randomUUID();
    stubOwnedCourse(courseId);

    ShareView share = service("https://ulearn.test/").createCourseShare(courseId, "my-course");

    assertThat(share.url()).isEqualTo("https://ulearn.test/s/my-course");
    assertThat(share.slug()).isEqualTo("my-course");
  }

  @Test
  void fallsBackToRelativeUrlWhenBaseIsUnset() {
    UUID courseId = UUID.randomUUID();
    stubOwnedCourse(courseId);

    ShareView share = service("").createCourseShare(courseId, null);

    assertThat(share.url()).matches("^/s/[A-Za-z0-9_-]{43}$");
    assertThat(share.slug()).isNull();
  }

  @Test
  void rejectsAnInvalidSlug() {
    UUID courseId = UUID.randomUUID();
    stubOwnedCourse(courseId);

    assertThatThrownBy(() -> service("").createCourseShare(courseId, "a"))
        .isInstanceOf(ShareValidationException.class);
  }

  @Test
  void rejectsDuplicateSlug() {
    UUID courseId = UUID.randomUUID();
    stubOwnedCourse(courseId);
    when(shareRepository.existsBySlugIgnoreCaseAndRevokedAtIsNull("taken")).thenReturn(true);

    assertThatThrownBy(() -> service("").createCourseShare(courseId, "taken"))
        .isInstanceOf(DuplicateShareLinkException.class);
  }

  @Test
  void resolvesPublicShareBySlug() {
    UUID courseId = UUID.randomUUID();
    ShareEntity share =
        new ShareEntity(
            "hash", "my-link", ShareResourceType.COURSE, courseId, ownerId, Instant.now());
    when(shareRepository.findBySlugIgnoreCaseAndRevokedAtIsNull("my-link"))
        .thenReturn(Optional.of(share));
    when(courseCatalog.getCourseContents(courseId))
        .thenReturn(course(courseId, CourseVisibility.SHARED));

    PublicShareView view = service("").getPublicShare("my-link");

    assertThat(view.resourceType()).isEqualTo(ShareResourceType.COURSE);
    assertThat(view.course()).isNotNull();
  }

  @Test
  void resolvesGeneratedTokenWhenNoSlugMatches() {
    UUID courseId = UUID.randomUUID();
    ShareEntity share =
        new ShareEntity(
            ShareTokens.hash("the-token"),
            null,
            ShareResourceType.COURSE,
            courseId,
            ownerId,
            Instant.now());
    when(shareRepository.findByTokenHashAndRevokedAtIsNull(ShareTokens.hash("the-token")))
        .thenReturn(Optional.of(share));
    when(courseCatalog.getCourseContents(courseId))
        .thenReturn(course(courseId, CourseVisibility.SHARED));

    assertThat(service("").getPublicShare("the-token").course()).isNotNull();
    assertThatThrownBy(() -> service("").getPublicShare("unknown"))
        .isInstanceOf(ShareNotFoundException.class);
  }
}
