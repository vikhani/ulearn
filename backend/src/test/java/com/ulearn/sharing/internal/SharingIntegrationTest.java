package com.ulearn.sharing.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.ulearn.BaseIntegrationTest;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import com.ulearn.catalog.api.CourseVisibility;
import com.ulearn.catalog.persistence.CourseEntity;
import com.ulearn.catalog.persistence.CourseRepository;
import com.ulearn.catalog.persistence.PlaylistEntity;
import com.ulearn.catalog.persistence.PlaylistRepository;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.compilations.api.CompilationVisibility;
import com.ulearn.compilations.persistence.CompilationEntity;
import com.ulearn.compilations.persistence.CompilationRepository;
import com.ulearn.sharing.api.ShareResourceType;
import com.ulearn.sharing.persistence.ShareEntity;
import com.ulearn.sharing.persistence.ShareRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Exercises the sharing contract against the real database: token generation and storage, owner
 * scoping, the anonymous read-only view, revocation, and the visibility rules from the sharing
 * spec.
 */
@Transactional
class SharingIntegrationTest extends BaseIntegrationTest {

  private static final String COURSE_PLAYLIST = "PLsharedCourse01";
  private static final String SECOND_PLAYLIST = "PLsharedCourse02";

  @Autowired CourseRepository courseRepository;

  @Autowired PlaylistRepository playlistRepository;

  @Autowired UserRepository userRepository;

  @Autowired CompilationRepository compilationRepository;

  @Autowired ShareRepository shareRepository;

  @AfterEach
  void clearSecurityContext() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void createsCourseShareAndServesContentsAnonymously() throws Exception {
    UUID courseId =
        addCourse(
            COURSE_PLAYLIST,
            video("s1", "Intro", 0, 90),
            video("s2", "Deep dive", 1, 120),
            video("s3", "Wrap up", 2, 60));

    SharedLink link = shareCourse(courseId);

    assertThat(link.token()).hasSize(43);
    assertThat(link.token()).matches("[A-Za-z0-9_-]+");
    assertThat(link.url()).isEqualTo("/s/" + link.token());

    ShareEntity stored = shareRepository.findById(link.shareId()).orElseThrow();
    assertThat(stored.getTokenHash()).hasSize(64).matches("[0-9a-f]+");
    assertThat(stored.getTokenHash()).isNotEqualTo(link.token());
    assertThat(stored.getTokenHash()).isEqualTo(ShareTokens.hash(link.token()));
    assertThat(stored.getResourceType()).isEqualTo(ShareResourceType.COURSE);
    assertThat(stored.getResourceId()).isEqualTo(courseId);
    assertThat(stored.isActive()).isTrue();

    mockMvc
        .perform(get("/api/public/shares/" + link.token()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.resourceType").value("COURSE"))
        .andExpect(jsonPath("$.course.name").value("Shared " + COURSE_PLAYLIST))
        .andExpect(jsonPath("$.course.playlistTitle").value("Shared " + COURSE_PLAYLIST))
        .andExpect(jsonPath("$.course.lessons.length()").value(3))
        .andExpect(jsonPath("$.course.lessons[0].title").value("Intro"))
        .andExpect(jsonPath("$.course.lessons[0].youtubeUrl").value(youtubeUrl("s1")))
        .andExpect(jsonPath("$.course.id").doesNotExist())
        .andExpect(jsonPath("$.course.progress").doesNotExist())
        .andExpect(jsonPath("$.course.lessons[0].completed").doesNotExist())
        .andExpect(jsonPath("$.compilation").doesNotExist())
        .andExpect(content().string(not(containsString("test-user"))))
        .andExpect(content().string(not(containsString(courseId.toString()))));
  }

  @Test
  void makesResourceShareableAndListsActiveLinksOnce() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    assertThat(loadCourse(courseId).getVisibility()).isEqualTo(CourseVisibility.PRIVATE);

    SharedLink first = shareCourse(courseId);
    assertThat(loadCourse(courseId).getVisibility()).isEqualTo(CourseVisibility.SHARED);

    mockMvc
        .perform(get("/api/courses/" + courseId + "/shares").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].id").value(first.shareId().toString()))
        .andExpect(jsonPath("$[0].resourceType").value("COURSE"))
        .andExpect(jsonPath("$[0].resourceId").value(courseId.toString()))
        .andExpect(jsonPath("$[0].url").isEmpty());

    SharedLink second = shareCourse(courseId);
    assertThat(second.token()).isNotEqualTo(first.token());
    mockMvc
        .perform(get("/api/courses/" + courseId + "/shares").with(basic()))
        .andExpect(jsonPath("$.length()").value(2));
  }

  @Test
  void deniesSharingAndListingForeignResources() throws Exception {
    UUID foreignCourseId = seedForeignCourse(true);
    UUID foreignCompilationId = seedForeignCompilation();

    postShare("/api/courses/" + foreignCourseId + "/shares")
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));
    postShare("/api/compilations/" + foreignCompilationId + "/shares")
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Compilation not found"));
    mockMvc
        .perform(get("/api/courses/" + foreignCourseId + "/shares").with(basic()))
        .andExpect(status().isNotFound());
    mockMvc
        .perform(get("/api/compilations/" + foreignCompilationId + "/shares").with(basic()))
        .andExpect(status().isNotFound());

    assertThat(shareRepository.count()).isZero();
  }

  @Test
  void rejectsAnonymousShareManagement() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));

    mockMvc
        .perform(post("/api/courses/" + courseId + "/shares"))
        .andExpect(status().isUnauthorized());
    mockMvc
        .perform(delete("/api/shares/" + UUID.randomUUID()))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void unknownAndRevokedTokensAreNotFound() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    SharedLink link = shareCourse(courseId);

    mockMvc
        .perform(get("/api/public/shares/" + "A".repeat(43)))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Share not found"));

    mockMvc
        .perform(delete("/api/shares/" + link.shareId()).with(basic()))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/api/public/shares/" + link.token()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Share not found"));
    mockMvc
        .perform(get("/api/courses/" + courseId + "/shares").with(basic()))
        .andExpect(jsonPath("$.length()").value(0));
    mockMvc
        .perform(delete("/api/shares/" + link.shareId()).with(basic()))
        .andExpect(status().isNotFound());
  }

  @Test
  void onlyOwnerCanRevokeShare() throws Exception {
    UUID foreignCourseId = seedForeignCourse(true);
    ShareEntity foreignShare =
        shareRepository.save(
            new ShareEntity(
                ShareTokens.hash("foreign-token"),
                null,
                ShareResourceType.COURSE,
                foreignCourseId,
                foreignCourseOwnerId(foreignCourseId),
                Instant.now()));

    mockMvc
        .perform(delete("/api/shares/" + foreignShare.getId()).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Share not found"));
    assertThat(shareRepository.findById(foreignShare.getId()).orElseThrow().isActive()).isTrue();

    mockMvc
        .perform(get("/api/public/shares/foreign-token"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.course.name").value("Foreign course"));
  }

  @Test
  void privateResourceAndItsLinksAreNotFound() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    SharedLink link = shareCourse(courseId);

    mockMvc
        .perform(
            patch("/api/courses/" + courseId)
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"visibility\":\"PRIVATE\"}"))
        .andExpect(status().isOk());

    mockMvc.perform(get("/api/public/shares/" + link.token())).andExpect(status().isNotFound());
    mockMvc
        .perform(get("/api/courses/" + courseId + "/shares").with(basic()))
        .andExpect(jsonPath("$.length()").value(0));
    assertThat(loadCourse(courseId).getVisibility()).isEqualTo(CourseVisibility.PRIVATE);

    mockMvc
        .perform(
            patch("/api/courses/" + courseId)
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"visibility\":\"SHARED\"}"))
        .andExpect(status().isOk());
    mockMvc.perform(get("/api/public/shares/" + link.token())).andExpect(status().isNotFound());
  }

  @Test
  void reflectsUpdatedCourseContents() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    SharedLink link = shareCourse(courseId);

    mockMvc
        .perform(
            patch("/api/courses/" + courseId)
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Renamed course\"}"))
        .andExpect(status().isOk());

    mockMvc
        .perform(get("/api/public/shares/" + link.token()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.course.name").value("Renamed course"));
  }

  @Test
  void sharesCompilationContentsWithoutProgress() throws Exception {
    UUID first = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    UUID second =
        addCourse(SECOND_PLAYLIST, video("p1", "Practice", 0, 30), video("p2", "Review", 1, 40));
    markLesson(first, lessonId(COURSE_PLAYLIST, "s1"));
    UUID compilationId = createCompilation("Shared bundle");
    addMember(compilationId, first).andExpect(status().isOk());
    addMember(compilationId, second).andExpect(status().isOk());

    mockMvc
        .perform(post("/api/compilations/" + compilationId + "/shares").with(basic()))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.resourceType").value("COMPILATION"));
    mockMvc
        .perform(get("/api/compilations/" + compilationId + "/shares").with(basic()))
        .andExpect(jsonPath("$.length()").value(1));

    String token = shareCompilation(compilationId);

    mockMvc
        .perform(get("/api/public/shares/" + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.resourceType").value("COMPILATION"))
        .andExpect(jsonPath("$.compilation.title").value("Shared bundle"))
        .andExpect(jsonPath("$.compilation.courses.length()").value(2))
        .andExpect(jsonPath("$.compilation.courses[0].name").value("Shared " + COURSE_PLAYLIST))
        .andExpect(jsonPath("$.compilation.courses[0].position").value(0))
        .andExpect(jsonPath("$.compilation.courses[0].lessons.length()").value(1))
        .andExpect(jsonPath("$.compilation.courses[1].lessons.length()").value(2))
        .andExpect(jsonPath("$.compilation.id").doesNotExist())
        .andExpect(jsonPath("$.compilation.courses[0].completedLessons").doesNotExist())
        .andExpect(jsonPath("$.compilation.progress").doesNotExist());
  }

  @Test
  void compilationPrivateSwitchRevokesItsLinks() throws Exception {
    UUID compilationId = createCompilation("Private bundle");
    String token = shareCompilation(compilationId);

    mockMvc
        .perform(
            patch("/api/compilations/" + compilationId)
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"visibility\":\"PRIVATE\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.visibility").value("PRIVATE"));

    mockMvc.perform(get("/api/public/shares/" + token)).andExpect(status().isNotFound());
    mockMvc
        .perform(get("/api/compilations/" + compilationId + "/shares").with(basic()))
        .andExpect(jsonPath("$.length()").value(0));
  }

  @Test
  void hidesSoftDeletedMemberFromSharedCompilationContents() throws Exception {
    UUID kept = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    UUID removed = addCourse(SECOND_PLAYLIST, video("p1", "Practice", 0, 30));
    UUID compilationId = createCompilation("Shared bundle");
    addMember(compilationId, kept).andExpect(status().isOk());
    addMember(compilationId, removed).andExpect(status().isOk());
    String token = shareCompilation(compilationId);

    mockMvc
        .perform(delete("/api/courses/" + removed).with(basic()))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/api/public/shares/" + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.compilation.courses.length()").value(1))
        .andExpect(jsonPath("$.compilation.courses[0].name").value("Shared " + COURSE_PLAYLIST))
        .andExpect(jsonPath("$.compilation.courses[0].position").value(0));
  }

  @Test
  void shareTouchesOnlyTheTargetResource() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    UUID otherCourseId = addCourse(SECOND_PLAYLIST, video("p1", "Practice", 0, 30));

    shareCourse(courseId);

    assertThat(loadCourse(courseId).getVisibility()).isEqualTo(CourseVisibility.SHARED);
    assertThat(loadCourse(otherCourseId).getVisibility()).isEqualTo(CourseVisibility.PRIVATE);
  }

  @Test
  void createsCourseShareWithCustomSlug() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));

    postShare("/api/courses/" + courseId + "/shares", "my-course")
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.url").value("/s/my-course"))
        .andExpect(jsonPath("$.slug").value("my-course"));

    mockMvc
        .perform(get("/api/public/shares/my-course"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.course.name").value("Shared " + COURSE_PLAYLIST));

    mockMvc
        .perform(get("/api/courses/" + courseId + "/shares").with(basic()))
        .andExpect(jsonPath("$[0].slug").value("my-course"))
        .andExpect(jsonPath("$[0].url").value("/s/my-course"));
  }

  @Test
  void blankSlugFallsBackToGeneratedToken() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));

    postShare("/api/courses/" + courseId + "/shares", "  ")
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.slug").isEmpty())
        .andExpect(jsonPath("$.url").value(matchesPattern("^/s/[A-Za-z0-9_-]{43}$")));
  }

  @Test
  void rejectsDuplicateSlugsCaseInsensitively() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    postShare("/api/courses/" + courseId + "/shares", "MyLink").andExpect(status().isCreated());

    postShare("/api/courses/" + courseId + "/shares", "mylink")
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.title").value("Share link taken"));
  }

  @Test
  void rejectsInvalidSlugs() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    for (String slug : List.of("ab", "has space", "api", "bad/slash", "A".repeat(33))) {
      postShare("/api/courses/" + courseId + "/shares", slug)
          .andExpect(status().isBadRequest())
          .andExpect(jsonPath("$.title").value("Invalid share link"));
    }
  }

  @Test
  void revokedCustomSlugStopsResolving() throws Exception {
    UUID courseId = addCourse(COURSE_PLAYLIST, video("s1", "Intro", 0, 90));
    MvcResult result =
        postShare("/api/courses/" + courseId + "/shares", "revoke-me")
            .andExpect(status().isCreated())
            .andReturn();
    UUID shareId =
        UUID.fromString(JsonPath.read(result.getResponse().getContentAsString(), "$.id"));

    mockMvc
        .perform(delete("/api/shares/" + shareId).with(basic()))
        .andExpect(status().isNoContent());
    mockMvc.perform(get("/api/public/shares/revoke-me")).andExpect(status().isNotFound());
  }

  private SharedLink shareCourse(UUID courseId) throws Exception {
    MvcResult result =
        postShare("/api/courses/" + courseId + "/shares")
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.resourceType").value("COURSE"))
            .andExpect(jsonPath("$.url").value(matchesPattern("^/s/[A-Za-z0-9_-]{43}$")))
            .andReturn();
    String body = result.getResponse().getContentAsString();
    return new SharedLink(
        UUID.fromString(JsonPath.read(body, "$.id")),
        ((String) JsonPath.read(body, "$.url")).substring("/s/".length()));
  }

  private String shareCompilation(UUID compilationId) throws Exception {
    MvcResult result =
        postShare("/api/compilations/" + compilationId + "/shares")
            .andExpect(status().isCreated())
            .andReturn();
    String url = JsonPath.read(result.getResponse().getContentAsString(), "$.url");
    return url.substring("/s/".length());
  }

  private ResultActions postShare(String path) throws Exception {
    return mockMvc.perform(post(path).with(basic()));
  }

  private ResultActions postShare(String path, String slug) throws Exception {
    return mockMvc.perform(
        post(path)
            .with(basic())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"link\":\"" + slug + "\"}"));
  }

  private CourseEntity loadCourse(UUID courseId) {
    return courseRepository.findById(courseId).orElseThrow();
  }

  private UUID createCompilation(String title) throws Exception {
    MvcResult result =
        mockMvc
            .perform(
                post("/api/compilations")
                    .with(basic())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"title\":\"" + title + "\"}"))
            .andExpect(status().isCreated())
            .andReturn();
    return UUID.fromString(JsonPath.read(result.getResponse().getContentAsString(), "$.id"));
  }

  private ResultActions addMember(UUID compilationId, UUID courseId) throws Exception {
    return mockMvc.perform(
        post("/api/compilations/" + compilationId + "/courses")
            .with(basic())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"courseId\":\"" + courseId + "\"}"));
  }

  private void markLesson(UUID courseId, UUID lessonId) throws Exception {
    mockMvc
        .perform(
            org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(
                    "/api/courses/" + courseId + "/lessons/" + lessonId + "/progress")
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"completed\":true}"))
        .andExpect(status().isOk());
  }

  private UUID addCourse(String playlistId, ResolvedVideo... videos) throws Exception {
    when(youTubeClient.resolvePlaylist(playlistId)).thenReturn(snapshot(playlistId, videos));
    MvcResult result =
        mockMvc
            .perform(
                post("/api/courses")
                    .with(basic())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"url\":\"" + playlistUrl(playlistId) + "\"}"))
            .andExpect(status().isCreated())
            .andReturn();
    return UUID.fromString(JsonPath.read(result.getResponse().getContentAsString(), "$.id"));
  }

  private UUID lessonId(String playlistId, String videoId) {
    return playlistRepository
        .findByYoutubePlaylistId(playlistId)
        .orElseThrow()
        .findLessonByVideoId(videoId)
        .orElseThrow()
        .getId();
  }

  private UUID seedForeignCourse(boolean shared) {
    UserEntity secondUser = userRepository.save(new UserEntity("sharing-second", "Second User"));
    PlaylistEntity playlist =
        playlistRepository
            .findByYoutubePlaylistId(COURSE_PLAYLIST)
            .orElseGet(() ->
                playlistRepository.save(new PlaylistEntity(COURSE_PLAYLIST, "Foreign playlist")));
    CourseEntity course =
        courseRepository.save(
            new CourseEntity(
                secondUser.getId(), playlist, "Foreign course", playlistUrl(COURSE_PLAYLIST)));
    if (shared) {
      course.setVisibility(CourseVisibility.SHARED);
      courseRepository.save(course);
    }
    return course.getId();
  }

  private UUID seedForeignCompilation() {
    UserEntity secondUser = userRepository.save(new UserEntity("sharing-third", "Third User"));
    CompilationEntity compilation =
        compilationRepository.save(new CompilationEntity(secondUser.getId(), "Foreign bundle"));
    compilation.setVisibility(CompilationVisibility.SHARED);
    return compilationRepository.save(compilation).getId();
  }

  private UUID foreignCourseOwnerId(UUID courseId) {
    return courseRepository.findById(courseId).orElseThrow().getOwnerId();
  }

  private static String playlistUrl(String playlistId) {
    return "https://www.youtube.com/playlist?list=" + playlistId;
  }

  private static String youtubeUrl(String videoId) {
    return "https://www.youtube.com/watch?v=" + videoId;
  }

  private static org.springframework.test.web.servlet.request.RequestPostProcessor basic() {
    return httpBasic("test-user", "test-password");
  }

  private static ResolvedPlaylist snapshot(String playlistId, ResolvedVideo... videos) {
    return new ResolvedPlaylist(playlistId, "Shared " + playlistId, List.of(videos));
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }

  private record SharedLink(UUID shareId, String token) {
    String url() {
      return "/s/" + token;
    }
  }
}
