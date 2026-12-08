package com.ulearn.compilations.internal;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.ulearn.BaseIntegrationTest;
import com.ulearn.catalog.persistence.CourseRepository;
import com.ulearn.catalog.persistence.PlaylistRepository;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.compilations.persistence.CompilationCourseRepository;
import com.ulearn.compilations.persistence.CompilationRepository;
import com.ulearn.sharing.persistence.ShareRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Exercises the hidden-member paths with real commits (no test transaction), so a not-found member
 * that poisons the surrounding transaction surfaces as an UnexpectedRollbackException instead of
 * passing under a rolled-back test transaction. Because it commits, it hard-deletes everything it
 * created in a finally block so the shared database is left clean for other tests.
 */
class CompilationsHiddenMemberCommitTest extends BaseIntegrationTest {

  private static final String PLAYLIST_A = "PLcommitHidden1";
  private static final String PLAYLIST_B = "PLcommitHidden2";

  @Autowired ShareRepository shareRepository;

  @Autowired CourseRepository courseRepository;

  @Autowired PlaylistRepository playlistRepository;

  @Autowired CompilationRepository compilationRepository;

  @Autowired CompilationCourseRepository compilationCourseRepository;

  @Autowired TransactionTemplate transactionTemplate;

  @Test
  void hidesSoftDeletedMemberAcrossListAndSharedView() throws Exception {
    List<UUID> createdCourses = new ArrayList<>();
    UUID compilationId = null;
    UUID shareId = null;
    try {
      UUID kept = addCourse(PLAYLIST_A, createdCourses, video("a1", "A1", 0, 100));
      UUID removed = addCourse(PLAYLIST_B, createdCourses, video("b1", "B1", 0, 100));

      compilationId = createCompilation("Commit path");
      addMember(compilationId, kept);
      addMember(compilationId, removed);
      MvcResult shareResult =
          mockMvc
              .perform(
                  post("/api/compilations/" + compilationId + "/shares")
                      .with(basic())
                      .contentType(MediaType.APPLICATION_JSON)
                      .content("{}"))
              .andExpect(status().isCreated())
              .andReturn();
      String shareBody = shareResult.getResponse().getContentAsString();
      shareId = UUID.fromString(JsonPath.read(shareBody, "$.id"));
      String token = ((String) JsonPath.read(shareBody, "$.url")).split("/s/")[1];

      mockMvc
          .perform(delete("/api/courses/" + removed).with(basic()))
          .andExpect(status().isNoContent());

      mockMvc
          .perform(get("/api/compilations").with(basic()))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.length()").value(1))
          .andExpect(jsonPath("$[0].courses.length()").value(1))
          .andExpect(jsonPath("$[0].courses[0].courseId").value(kept.toString()));

      mockMvc
          .perform(get("/api/public/shares/" + token))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.compilation.courses.length()").value(1));
    } finally {
      final UUID share = shareId;
      final UUID compilation = compilationId;
      final List<UUID> courses = createdCourses;
      transactionTemplate.executeWithoutResult(status -> cleanup(share, compilation, courses));
    }
  }

  /** Hard-deletes the committed rows so this non-transactional test leaves no trace. */
  private void cleanup(UUID shareId, UUID compilationId, List<UUID> courseIds) {
    if (shareId != null) {
      shareRepository.deleteById(shareId);
    }
    if (compilationId != null) {
      compilationCourseRepository.deleteByCompilationId(compilationId);
      compilationRepository.deleteById(compilationId);
    }
    courseIds.forEach(courseRepository::deleteById);
    for (String playlistId : List.of(PLAYLIST_A, PLAYLIST_B)) {
      playlistRepository.findByYoutubePlaylistId(playlistId).ifPresent(playlistRepository::delete);
    }
  }

  private UUID addCourse(String playlistId, List<UUID> createdCourses, ResolvedVideo... videos)
      throws Exception {
    when(youTubeClient.resolvePlaylist(playlistId))
        .thenReturn(new ResolvedPlaylist(playlistId, "Commit " + playlistId, List.of(videos)));
    MvcResult result =
        mockMvc
            .perform(
                post("/api/courses")
                    .with(basic())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"url\":\"https://www.youtube.com/playlist?list=" + playlistId + "\"}"))
            .andExpect(status().isCreated())
            .andReturn();
    UUID id = UUID.fromString(JsonPath.read(result.getResponse().getContentAsString(), "$.id"));
    createdCourses.add(id);
    return id;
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

  private void addMember(UUID compilationId, UUID courseId) throws Exception {
    mockMvc
        .perform(
            post("/api/compilations/" + compilationId + "/courses")
                .with(basic())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"courseId\":\"" + courseId + "\"}"))
        .andExpect(status().isOk());
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }

  private static RequestPostProcessor basic() {
    return httpBasic("test-user", "test-password");
  }
}
