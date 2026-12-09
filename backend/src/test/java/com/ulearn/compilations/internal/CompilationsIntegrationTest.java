package com.ulearn.compilations.internal;

import static org.hamcrest.Matchers.closeTo;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.ulearn.BaseIntegrationTest;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import com.ulearn.catalog.persistence.CourseEntity;
import com.ulearn.catalog.persistence.CourseRepository;
import com.ulearn.catalog.persistence.PlaylistEntity;
import com.ulearn.catalog.persistence.PlaylistRepository;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.compilations.persistence.CompilationEntity;
import com.ulearn.compilations.persistence.CompilationRepository;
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

@Transactional
class CompilationsIntegrationTest extends BaseIntegrationTest {

  private static final String PLAYLIST_A = "PLcompilationA1";
  private static final String PLAYLIST_B = "PLcompilationB1";

  @Autowired CourseRepository courseRepository;

  @Autowired PlaylistRepository playlistRepository;

  @Autowired UserRepository userRepository;

  @Autowired CompilationRepository compilationRepository;

  @AfterEach
  void clearSecurityContext() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void createsAndListsOwnedCompilations() throws Exception {
    UUID compilationId = createCompilation("Algebra");

    mockMvc
        .perform(get("/api/compilations").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].id").value(compilationId.toString()))
        .andExpect(jsonPath("$[0].title").value("Algebra"))
        .andExpect(jsonPath("$[0].visibility").value("PRIVATE"))
        .andExpect(jsonPath("$[0].courses").isEmpty())
        .andExpect(jsonPath("$[0].progress.progressPercent").doesNotExist())
        .andExpect(jsonPath("$[0].progress.totalLessons").value(0));

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.title").value("Algebra"));
  }

  @Test
  void rejectsMissingTitle() throws Exception {
    mockMvc
        .perform(
            post("/api/compilations")
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Invalid compilation request"));

    mockMvc
        .perform(
            post("/api/compilations")
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"   \"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void renamesAndChangesVisibility() throws Exception {
    UUID compilationId = createCompilation("Algebra");

    mockMvc
        .perform(
            patch(compilationUrl(compilationId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Linear Algebra\",\"visibility\":\"SHARED\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.title").value("Linear Algebra"))
        .andExpect(jsonPath("$.visibility").value("SHARED"));

    mockMvc
        .perform(
            patch(compilationUrl(compilationId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"visibility\":\"PRIVATE\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.title").value("Linear Algebra"))
        .andExpect(jsonPath("$.visibility").value("PRIVATE"));

    mockMvc
        .perform(
            patch(compilationUrl(compilationId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"\"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void addsRemovesAndReordersMembers() throws Exception {
    UUID first = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID second = addCourse(PLAYLIST_B, video("b1", "B1", 0, 100));
    UUID compilationId = createCompilation("Bundle");

    addMember(compilationId, first)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1))
        .andExpect(jsonPath("$.courses[0].courseId").value(first.toString()))
        .andExpect(jsonPath("$.courses[0].position").value(0));

    addMember(compilationId, second)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(2))
        .andExpect(jsonPath("$.courses[1].courseId").value(second.toString()))
        .andExpect(jsonPath("$.courses[1].position").value(1));

    reorder(compilationId, List.of(second, first))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses[0].courseId").value(second.toString()))
        .andExpect(jsonPath("$.courses[0].position").value(0))
        .andExpect(jsonPath("$.courses[1].courseId").value(first.toString()))
        .andExpect(jsonPath("$.courses[1].position").value(1));

    mockMvc
        .perform(delete(courseMemberUrl(compilationId, second)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1))
        .andExpect(jsonPath("$.courses[0].courseId").value(first.toString()))
        .andExpect(jsonPath("$.courses[0].position").value(0));
  }

  @Test
  void rejectsNotOwnedAndDuplicateAdds() throws Exception {
    UUID owned = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID foreign = seedForeignCourse();
    UUID compilationId = createCompilation("Bundle");

    addMember(compilationId, foreign)
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));

    addMember(compilationId, owned).andExpect(status().isOk());

    addMember(compilationId, owned)
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.title").value("Duplicate course"));

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1));
  }

  @Test
  void reportsWeightedProgressAcrossMembers() throws Exception {
    UUID first =
        addCourse(
            PLAYLIST_A,
            video("a1", "A1", 0, 100),
            video("a2", "A2", 1, 100),
            video("a3", "A3", 2, 100));
    UUID second = addCourse(PLAYLIST_B, video("b1", "B1", 0, 100), video("b2", "B2", 1, 100));
    markLesson(first, lessonId(PLAYLIST_A, "a1"));
    markLesson(second, lessonId(PLAYLIST_B, "b1"));
    markLesson(second, lessonId(PLAYLIST_B, "b2"));

    UUID compilationId = createCompilation("Weighted");
    addMember(compilationId, first).andExpect(status().isOk());
    addMember(compilationId, second).andExpect(status().isOk());

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.progress.completedLessons").value(3))
        .andExpect(jsonPath("$.progress.totalLessons").value(5))
        .andExpect(jsonPath("$.progress.progressPercent").value(closeTo(60.0, 0.001)))
        .andExpect(jsonPath("$.courses[0].completedLessons").value(1))
        .andExpect(jsonPath("$.courses[0].totalLessons").value(3))
        .andExpect(jsonPath("$.courses[1].completedLessons").value(2))
        .andExpect(jsonPath("$.courses[1].totalLessons").value(2));
  }

  @Test
  void reportsNullProgressWhenMembersHaveNoLessons() throws Exception {
    UUID emptyCourse = addCourse(PLAYLIST_A);
    UUID compilationId = createCompilation("Empty");
    addMember(compilationId, emptyCourse).andExpect(status().isOk());

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1))
        .andExpect(jsonPath("$.progress.progressPercent").doesNotExist())
        .andExpect(jsonPath("$.progress.totalLessons").value(0));
  }

  @Test
  void deletesCompilationWithoutDeletingCourses() throws Exception {
    UUID courseId = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID compilationId = createCompilation("Bundle");
    addMember(compilationId, courseId).andExpect(status().isOk());

    mockMvc
        .perform(delete(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Compilation not found"));

    mockMvc
        .perform(get("/api/courses").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].id").value(courseId.toString()));
  }

  @Test
  void rejectsForeignOrMissingCompilation() throws Exception {
    UUID foreignCompilationId = seedForeignCompilation();

    mockMvc
        .perform(get(compilationUrl(foreignCompilationId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Compilation not found"));
    mockMvc
        .perform(get(compilationUrl(UUID.randomUUID())).with(basic()))
        .andExpect(status().isNotFound());
  }

  @Test
  void listsOnlyOwnersCompilations() throws Exception {
    createCompilation("Mine");
    seedForeignCompilation();

    mockMvc
        .perform(get("/api/compilations").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].title").value("Mine"));
  }

  @Test
  void rejectsInvalidReorder() throws Exception {
    UUID first = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID second = addCourse(PLAYLIST_B, video("b1", "B1", 0, 100));
    UUID compilationId = createCompilation("Bundle");
    addMember(compilationId, first).andExpect(status().isOk());
    addMember(compilationId, second).andExpect(status().isOk());

    reorder(compilationId, List.of(first))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Invalid compilation request"));

    reorder(compilationId, List.of(first, first)).andExpect(status().isBadRequest());
    reorder(compilationId, List.of(first, UUID.randomUUID())).andExpect(status().isBadRequest());
  }

  @Test
  void rejectsRemovingCourseNotInCompilation() throws Exception {
    UUID courseId = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID compilationId = createCompilation("Bundle");

    mockMvc
        .perform(delete(courseMemberUrl(compilationId, courseId)).with(basic()))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Invalid compilation request"));
  }

  @Test
  void hidesSoftDeletedMembersWithoutBreakingTheCompilation() throws Exception {
    UUID kept = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100), video("a2", "A2", 1, 100));
    UUID removed = addCourse(PLAYLIST_B, video("b1", "B1", 0, 100));
    markLesson(kept, lessonId(PLAYLIST_A, "a1"));
    markLesson(removed, lessonId(PLAYLIST_B, "b1"));
    UUID compilationId = createCompilation("Bundle");
    addMember(compilationId, kept).andExpect(status().isOk());
    addMember(compilationId, removed).andExpect(status().isOk());

    // Soft-deleting a member must not break its compilation (ADR-0006): it resolves as hidden.
    mockMvc
        .perform(delete("/api/courses/" + removed).with(basic()))
        .andExpect(status().isNoContent());

    mockMvc
        .perform(get("/api/compilations").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].courses.length()").value(1))
        .andExpect(jsonPath("$[0].courses[0].courseId").value(kept.toString()))
        .andExpect(jsonPath("$[0].courses[0].position").value(0))
        .andExpect(jsonPath("$[0].progress.completedLessons").value(1))
        .andExpect(jsonPath("$[0].progress.totalLessons").value(2));

    mockMvc
        .perform(get(compilationUrl(compilationId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1))
        .andExpect(jsonPath("$.courses[0].courseId").value(kept.toString()));
  }

  @Test
  void reordersVisibleMembersWhenMemberIsHidden() throws Exception {
    UUID visible = addCourse(PLAYLIST_A, video("a1", "A1", 0, 100));
    UUID hidden = addCourse(PLAYLIST_B, video("b1", "B1", 0, 100));
    UUID compilationId = createCompilation("Bundle");
    addMember(compilationId, visible).andExpect(status().isOk());
    addMember(compilationId, hidden).andExpect(status().isOk());

    mockMvc
        .perform(delete("/api/courses/" + hidden).with(basic()))
        .andExpect(status().isNoContent());

    // Reordering the visible member must not fail because a hidden member still holds a position.
    reorder(compilationId, List.of(visible))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.courses.length()").value(1))
        .andExpect(jsonPath("$.courses[0].courseId").value(visible.toString()))
        .andExpect(jsonPath("$.courses[0].position").value(0));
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
        post(courseMemberUrl(compilationId))
            .with(basic())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"courseId\":\"" + courseId + "\"}"));
  }

  private ResultActions reorder(UUID compilationId, List<UUID> courseIds) throws Exception {
    String body =
        "{\"courseIds\":["
            + courseIds.stream()
                .map(id -> "\"" + id + "\"")
                .reduce((a, b) -> a + "," + b)
                .orElse("")
            + "]}";
    return mockMvc.perform(
        put(compilationUrl(compilationId) + "/courses/order")
            .with(basic())
            .contentType(MediaType.APPLICATION_JSON)
            .content(body));
  }

  private void markLesson(UUID courseId, UUID lessonId) throws Exception {
    mockMvc
        .perform(
            put("/api/courses/" + courseId + "/lessons/" + lessonId + "/progress")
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

  private UUID seedForeignCourse() {
    UserEntity secondUser =
        userRepository.save(new UserEntity("compilations-second", "Second User"));
    PlaylistEntity playlist =
        playlistRepository
            .findByYoutubePlaylistId(PLAYLIST_A)
            .orElseGet(() -> playlistRepository.save(new PlaylistEntity(PLAYLIST_A, "Foreign")));
    return courseRepository
        .save(new CourseEntity(secondUser.getId(), playlist, "Foreign", playlistUrl(PLAYLIST_A)))
        .getId();
  }

  private UUID seedForeignCompilation() {
    UserEntity secondUser = userRepository.save(new UserEntity("compilations-third", "Third User"));
    return compilationRepository
        .save(new CompilationEntity(secondUser.getId(), "Foreign compilation"))
        .getId();
  }

  private UUID lessonId(String playlistId, String videoId) {
    return playlistRepository
        .findByYoutubePlaylistId(playlistId)
        .orElseThrow()
        .findLessonByVideoId(videoId)
        .orElseThrow()
        .getId();
  }

  private static String compilationUrl(UUID compilationId) {
    return "/api/compilations/" + compilationId;
  }

  private static String courseMemberUrl(UUID compilationId) {
    return "/api/compilations/" + compilationId + "/courses";
  }

  private static String courseMemberUrl(UUID compilationId, UUID courseId) {
    return courseMemberUrl(compilationId) + "/" + courseId;
  }

  private static String playlistUrl(String playlistId) {
    return "https://www.youtube.com/playlist?list=" + playlistId;
  }

  private static org.springframework.test.web.servlet.request.RequestPostProcessor basic() {
    return httpBasic("test-user", "test-password");
  }

  private static ResolvedPlaylist snapshot(String playlistId, ResolvedVideo... videos) {
    return new ResolvedPlaylist(playlistId, "Compilation " + playlistId, List.of(videos));
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }
}
