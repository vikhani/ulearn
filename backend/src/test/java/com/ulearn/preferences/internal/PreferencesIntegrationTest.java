package com.ulearn.preferences.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ulearn.BaseIntegrationTest;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import com.ulearn.catalog.persistence.CourseRepository;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.preferences.api.DefaultCourseVisibility;
import com.ulearn.preferences.api.Theme;
import com.ulearn.preferences.persistence.UserPreferencesEntity;
import com.ulearn.preferences.persistence.UserPreferencesRepository;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class PreferencesIntegrationTest extends BaseIntegrationTest {

  private static final String PLAYLIST_ID = "PLpreferencesabc";
  private static final String PLAYLIST_URL = "https://www.youtube.com/playlist?list=" + PLAYLIST_ID;

  @Autowired UserPreferencesRepository userPreferencesRepository;

  @Autowired UserRepository userRepository;

  @Autowired CourseRepository courseRepository;

  @Test
  void returnsDefaultsBeforeAnyChange() throws Exception {
    mockMvc
        .perform(get("/api/preferences").with(httpBasic("test-user", "test-password")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.theme").value("LIGHT"))
        .andExpect(jsonPath("$.defaultCourseVisibility").value("PRIVATE"));

    assertThat(userPreferencesRepository.count()).isZero();
  }

  @Test
  void savesPreferencesAndReadsThemBack() throws Exception {
    savePreferences("DARK", "SHARED")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.theme").value("DARK"))
        .andExpect(jsonPath("$.defaultCourseVisibility").value("SHARED"));

    mockMvc
        .perform(get("/api/preferences").with(httpBasic("test-user", "test-password")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.theme").value("DARK"))
        .andExpect(jsonPath("$.defaultCourseVisibility").value("SHARED"));
  }

  @Test
  void returnsOnlyTheAuthenticatedOwnersPreferences() throws Exception {
    UUID otherUserId = userRepository.save(new UserEntity("other-owner", "other-owner")).getId();
    userPreferencesRepository.save(
        new UserPreferencesEntity(otherUserId, Theme.DARK, DefaultCourseVisibility.SHARED));

    mockMvc
        .perform(get("/api/preferences").with(httpBasic("test-user", "test-password")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.theme").value("LIGHT"))
        .andExpect(jsonPath("$.defaultCourseVisibility").value("PRIVATE"));

    savePreferences("SYSTEM", "PRIVATE").andExpect(status().isOk());

    UserPreferencesEntity other = userPreferencesRepository.findById(otherUserId).orElseThrow();
    assertThat(other.getTheme()).isEqualTo(Theme.DARK);
    assertThat(other.getDefaultCourseVisibility()).isEqualTo(DefaultCourseVisibility.SHARED);
  }

  @Test
  void rejectsMissingPreferencesBody() throws Exception {
    mockMvc
        .perform(
            put("/api/preferences")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void rejectsUnknownPreferenceValues() throws Exception {
    mockMvc
        .perform(
            put("/api/preferences")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"theme\":\"NEON\",\"defaultCourseVisibility\":\"SHARED\"}"))
        .andExpect(status().isBadRequest());

    assertThat(userPreferencesRepository.count()).isZero();
  }

  @Test
  void rejectsUnknownDefaultCourseVisibility() throws Exception {
    mockMvc
        .perform(
            put("/api/preferences")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"theme\":\"LIGHT\",\"defaultCourseVisibility\":\"PUBLIC\"}"))
        .andExpect(status().isBadRequest());

    assertThat(userPreferencesRepository.count()).isZero();
  }

  @Test
  void rejectsUnauthenticatedRequests() throws Exception {
    mockMvc.perform(get("/api/preferences")).andExpect(status().isUnauthorized());
  }

  @Test
  void appliesSavedVisibilityToNewCourseWithoutExplicitValue() throws Exception {
    savePreferences("LIGHT", "SHARED").andExpect(status().isOk());
    when(youTubeClient.resolvePlaylist(PLAYLIST_ID)).thenReturn(snapshot(video("v1", "First")));

    mockMvc
        .perform(
            post("/api/courses")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\"" + PLAYLIST_URL + "\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.visibility").value("SHARED"));
  }

  @Test
  void explicitVisibilityWinsOverThePreference() throws Exception {
    savePreferences("LIGHT", "SHARED").andExpect(status().isOk());
    when(youTubeClient.resolvePlaylist(PLAYLIST_ID)).thenReturn(snapshot(video("v1", "First")));

    mockMvc
        .perform(
            post("/api/courses")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\"" + PLAYLIST_URL + "\",\"visibility\":\"PRIVATE\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.visibility").value("PRIVATE"));
  }

  @Test
  void defaultsToPrivateWhenNoPreferenceIsStored() throws Exception {
    when(youTubeClient.resolvePlaylist(PLAYLIST_ID)).thenReturn(snapshot(video("v1", "First")));

    mockMvc
        .perform(
            post("/api/courses")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\"" + PLAYLIST_URL + "\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.visibility").value("PRIVATE"));

    assertThat(courseRepository.count()).isEqualTo(1);
  }

  private ResultActions savePreferences(String theme, String defaultCourseVisibility)
      throws Exception {
    return mockMvc.perform(
        put("/api/preferences")
            .with(httpBasic("test-user", "test-password"))
            .contentType(MediaType.APPLICATION_JSON)
            .content(
                "{\"theme\":\""
                    + theme
                    + "\",\"defaultCourseVisibility\":\""
                    + defaultCourseVisibility
                    + "\"}"));
  }

  private static ResolvedPlaylist snapshot(ResolvedVideo... videos) {
    return new ResolvedPlaylist(PLAYLIST_ID, "Study", List.of(videos));
  }

  private static ResolvedVideo video(String videoId, String title) {
    return new ResolvedVideo(videoId, title, 0, 90);
  }
}
