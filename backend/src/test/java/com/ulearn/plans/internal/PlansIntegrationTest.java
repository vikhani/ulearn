package com.ulearn.plans.internal;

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
import com.ulearn.catalog.youtube.YouTubeClient;
import com.ulearn.plans.persistence.StudyPlanEntity;
import com.ulearn.plans.persistence.StudyPlanRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class PlansIntegrationTest extends BaseIntegrationTest {

  private static final String PLAYLIST_ID = "PLplansintegration1";
  private static final String PLAYLIST_URL = "https://www.youtube.com/playlist?list=" + PLAYLIST_ID;

  @Autowired CourseRepository courseRepository;

  @Autowired PlaylistRepository playlistRepository;

  @Autowired UserRepository userRepository;

  @Autowired StudyPlanRepository studyPlanRepository;

  @MockitoBean YouTubeClient youTubeClient;

  @AfterEach
  void clearSecurityContext() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void createsAndReplacesTheGoal() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));

    putGoal(courseId, "{\"targetType\":\"DATE\",\"targetDate\":\"" + future() + "\"}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.targetType").value("DATE"))
        .andExpect(jsonPath("$.targetDate").value(future().toString()))
        .andExpect(jsonPath("$.targetPercent").doesNotExist());

    mockMvc
        .perform(get(goalUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.targetType").value("DATE"));

    putGoal(courseId, "{\"targetType\":\"PERCENT\",\"targetPercent\":75}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.targetType").value("PERCENT"))
        .andExpect(jsonPath("$.targetPercent").value(75))
        .andExpect(jsonPath("$.targetDate").doesNotExist());

    mockMvc
        .perform(get(goalUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.targetType").value("PERCENT"))
        .andExpect(jsonPath("$.targetPercent").value(75));
  }

  @Test
  void rejectsInvalidGoalTargets() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));

    putGoal(courseId, "{\"targetType\":\"DATE\",\"targetDate\":\"" + past() + "\"}")
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Invalid plan request"));

    putGoal(courseId, "{\"targetType\":\"PERCENT\",\"targetPercent\":150}")
        .andExpect(status().isBadRequest());
    putGoal(courseId, "{\"targetType\":\"PERCENT\",\"targetPercent\":-1}")
        .andExpect(status().isBadRequest());
    putGoal(courseId, "{\"targetType\":\"DATE\"}").andExpect(status().isBadRequest());
    putGoal(courseId, "{\"targetType\":\"PERCENT\"}").andExpect(status().isBadRequest());
  }

  @Test
  void deletesTheGoalAndReportsMissingGoal() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));
    putGoal(courseId, "{\"targetType\":\"PERCENT\",\"targetPercent\":50}")
        .andExpect(status().isOk());

    mockMvc.perform(delete(goalUrl(courseId)).with(basic())).andExpect(status().isNoContent());

    mockMvc
        .perform(get(goalUrl(courseId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Goal not found"));
  }

  @Test
  void rejectsGoalForForeignOrMissingCourse() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));
    putGoal(courseId, "{\"targetType\":\"PERCENT\",\"targetPercent\":50}")
        .andExpect(status().isOk());

    UUID foreignCourseId = seedForeignCourse();

    mockMvc
        .perform(get(goalUrl(foreignCourseId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));
    mockMvc
        .perform(get(goalUrl(UUID.randomUUID())).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));
  }

  @Test
  void createsPlanWithDerivedPace() throws Exception {
    UUID courseId =
        addCourse(
            video("v1", "First", 0, 100),
            video("v2", "Second", 1, 100),
            video("v3", "Third", 2, 100));

    mockMvc
        .perform(
            post(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + future() + "\",\"weeklyCommitment\":3}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.targetDate").value(future().toString()))
        .andExpect(jsonPath("$.weeklyCommitment").value(3))
        .andExpect(jsonPath("$.startDate").value(LocalDate.now().toString()))
        .andExpect(jsonPath("$.status.status").value("ON_TRACK"))
        .andExpect(jsonPath("$.status.totalLessons").value(3))
        .andExpect(jsonPath("$.status.completedLessons").value(0))
        .andExpect(jsonPath("$.status.requiredPacePerWeek").value(closeTo(1.5, 0.001)))
        .andExpect(jsonPath("$.status.daysRemaining").value(14));
  }

  @Test
  void rejectsPlanWithTargetBeforeStartOrInvalidCommitment() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));

    mockMvc
        .perform(
            post(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + past() + "\",\"weeklyCommitment\":3}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Invalid plan request"));

    mockMvc
        .perform(
            post(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + future() + "\",\"weeklyCommitment\":0}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void reportsBehindScheduleWithShortfall() throws Exception {
    UUID courseId =
        addCourse(
            video("v1", "First", 0, 100),
            video("v2", "Second", 1, 100),
            video("v3", "Third", 2, 100));
    savePlan(courseId, -7, 14, 3);

    mockMvc
        .perform(get(planUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status.status").value("BEHIND"))
        .andExpect(jsonPath("$.status.expectedLessons").value(closeTo(1.0, 0.001)))
        .andExpect(jsonPath("$.status.shortfallLessons").value(1))
        .andExpect(jsonPath("$.status.completedLessons").value(0));
  }

  @Test
  void reportsOnTrackWhenActualMeetsExpected() throws Exception {
    UUID courseId =
        addCourse(
            video("v1", "First", 0, 100),
            video("v2", "Second", 1, 100),
            video("v3", "Third", 2, 100));
    savePlan(courseId, -7, 14, 3);
    markLesson(courseId, lessonId("v1"), true);

    mockMvc
        .perform(get(planUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status.status").value("ON_TRACK"))
        .andExpect(jsonPath("$.status.shortfallLessons").value(0));
  }

  @Test
  void reportsAheadWhenActualExceedsExpected() throws Exception {
    UUID courseId =
        addCourse(
            video("v1", "First", 0, 100),
            video("v2", "Second", 1, 100),
            video("v3", "Third", 2, 100));
    savePlan(courseId, -7, 14, 3);
    markLesson(courseId, lessonId("v1"), true);
    markLesson(courseId, lessonId("v2"), true);

    mockMvc
        .perform(get(planUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status.status").value("AHEAD"));
  }

  @Test
  void reportsCompletedWhenCourseReachesThePlanTarget() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100), video("v2", "Second", 1, 100));
    savePlan(courseId, -7, 14, 3);
    markLesson(courseId, lessonId("v1"), true);
    markLesson(courseId, lessonId("v2"), true);

    mockMvc
        .perform(get(planUrl(courseId)).with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status.status").value("COMPLETED"))
        .andExpect(jsonPath("$.status.requiredPacePerWeek").value(closeTo(0.0, 0.001)));
  }

  @Test
  void updatesPlanAndRecomputesStatus() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));
    mockMvc
        .perform(
            post(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + future() + "\",\"weeklyCommitment\":1}"))
        .andExpect(status().isCreated());

    mockMvc
        .perform(
            patch(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + future(28) + "\",\"weeklyCommitment\":2}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.targetDate").value(future(28).toString()))
        .andExpect(jsonPath("$.weeklyCommitment").value(2))
        .andExpect(jsonPath("$.status.daysRemaining").value(28))
        .andExpect(jsonPath("$.status.requiredPacePerWeek").value(closeTo(0.25, 0.001)));
  }

  @Test
  void deletesPlanAndReportsMissingPlan() throws Exception {
    UUID courseId = addCourse(video("v1", "First", 0, 100));
    mockMvc
        .perform(
            post(planUrl(courseId))
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetDate\":\"" + future() + "\",\"weeklyCommitment\":1}"))
        .andExpect(status().isCreated());

    mockMvc.perform(delete(planUrl(courseId)).with(basic())).andExpect(status().isNoContent());
    mockMvc
        .perform(get(planUrl(courseId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Plan not found"));

    mockMvc
        .perform(get("/api/plans").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isEmpty());
  }

  @Test
  void rejectsPlanForForeignOrMissingCourse() throws Exception {
    UUID foreignCourseId = seedForeignCourse();

    mockMvc
        .perform(get(planUrl(foreignCourseId)).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));
    mockMvc
        .perform(get(planUrl(UUID.randomUUID())).with(basic()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.title").value("Course not found"));
  }

  @Test
  void listsOnlyTheOwnersPlans() throws Exception {
    UUID ownCourseId = addCourse(video("v1", "First", 0, 100));
    savePlan(ownCourseId, 0, 14, 1);
    UUID foreignCourseId = seedForeignCourse();
    studyPlanRepository.save(new StudyPlanEntity(foreignCourseId, future(14), 1, LocalDate.now()));

    mockMvc
        .perform(get("/api/plans").with(basic()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].courseId").value(ownCourseId.toString()));
  }

  private ResultActions putGoal(UUID courseId, String body) throws Exception {
    return mockMvc.perform(
        put(goalUrl(courseId)).with(basic()).contentType(MediaType.APPLICATION_JSON).content(body));
  }

  private void savePlan(
      UUID courseId, int startOffsetDays, int targetOffsetDays, int weeklyCommitment) {
    studyPlanRepository.save(
        new StudyPlanEntity(
            courseId,
            LocalDate.now().plusDays(targetOffsetDays),
            weeklyCommitment,
            LocalDate.now().plusDays(startOffsetDays)));
  }

  private void markLesson(UUID courseId, UUID lessonId, boolean completed) throws Exception {
    mockMvc
        .perform(
            put("/api/courses/" + courseId + "/lessons/" + lessonId + "/progress")
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"completed\":" + completed + "}"))
        .andExpect(status().isOk());
  }

  private UUID addCourse(ResolvedVideo... videos) throws Exception {
    when(youTubeClient.resolvePlaylist(PLAYLIST_ID)).thenReturn(snapshot(videos));
    MvcResult result =
        mockMvc
            .perform(
                post("/api/courses")
                    .with(basic())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"url\":\"" + PLAYLIST_URL + "\"}"))
            .andExpect(status().isCreated())
            .andReturn();
    return UUID.fromString(JsonPath.read(result.getResponse().getContentAsString(), "$.id"));
  }

  private UUID seedForeignCourse() {
    UserEntity secondUser = userRepository.save(new UserEntity("plans-second", "Second User"));
    PlaylistEntity playlist =
        playlistRepository
            .findByYoutubePlaylistId(PLAYLIST_ID)
            .orElseGet(() -> playlistRepository.save(new PlaylistEntity(PLAYLIST_ID, "Plans")));
    return courseRepository
        .save(new CourseEntity(secondUser.getId(), playlist, "Foreign", PLAYLIST_URL))
        .getId();
  }

  private UUID lessonId(String videoId) {
    return playlistRepository
        .findByYoutubePlaylistId(PLAYLIST_ID)
        .orElseThrow()
        .findLessonByVideoId(videoId)
        .orElseThrow()
        .getId();
  }

  private static LocalDate future() {
    return LocalDate.now().plusDays(14);
  }

  private static LocalDate future(int days) {
    return LocalDate.now().plusDays(days);
  }

  private static LocalDate past() {
    return LocalDate.now().minusDays(1);
  }

  private static String goalUrl(UUID courseId) {
    return "/api/courses/" + courseId + "/goal";
  }

  private static String planUrl(UUID courseId) {
    return "/api/courses/" + courseId + "/plan";
  }

  private static org.springframework.test.web.servlet.request.RequestPostProcessor basic() {
    return httpBasic("test-user", "test-password");
  }

  private static ResolvedPlaylist snapshot(ResolvedVideo... videos) {
    return new ResolvedPlaylist(PLAYLIST_ID, "Plans", List.of(videos));
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }
}
