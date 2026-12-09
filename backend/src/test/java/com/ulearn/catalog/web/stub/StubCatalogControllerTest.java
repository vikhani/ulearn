package com.ulearn.catalog.web.stub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ulearn.catalog.web.CatalogExceptionHandler;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.catalog.youtube.stub.StubYouTubeClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class StubCatalogControllerTest {

  private StubYouTubeClient client;
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    client = new StubYouTubeClient();
    mockMvc =
        MockMvcBuilders.standaloneSetup(new StubCatalogController(client))
            .setControllerAdvice(new CatalogExceptionHandler())
            .build();
  }

  @Test
  void addsVideoToFixturePlaylist() throws Exception {
    mockMvc
        .perform(
            post("/api/stub/playlists/" + StubYouTubeClient.STUDY_PLAYLIST_ID + "/videos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"videoId\":\"stubVideo004\",\"title\":\"New lesson\","
                        + "\"durationSeconds\":42}"))
        .andExpect(status().isCreated());

    assertThat(client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID).videos())
        .extracting(ResolvedVideo::videoId)
        .contains("stubVideo004");
  }

  @Test
  void removesVideoFromFixturePlaylist() throws Exception {
    mockMvc
        .perform(
            delete(
                "/api/stub/playlists/"
                    + StubYouTubeClient.STUDY_PLAYLIST_ID
                    + "/videos/stubVideo002"))
        .andExpect(status().isNoContent());

    assertThat(client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID).videos())
        .extracting(ResolvedVideo::videoId)
        .doesNotContain("stubVideo002");
  }

  @Test
  void removingUnknownVideoReturnsNotFound() throws Exception {
    mockMvc
        .perform(
            delete("/api/stub/playlists/" + StubYouTubeClient.STUDY_PLAYLIST_ID + "/videos/nope"))
        .andExpect(status().isNotFound());
  }

  @Test
  void rejectsBlankVideoId() throws Exception {
    mockMvc
        .perform(
            post("/api/stub/playlists/" + StubYouTubeClient.STUDY_PLAYLIST_ID + "/videos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"videoId\":\"\",\"title\":\"New lesson\",\"durationSeconds\":42}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void addingToUnknownPlaylistIsUnprocessable() throws Exception {
    mockMvc
        .perform(
            post("/api/stub/playlists/unknown/videos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"videoId\":\"v1\",\"title\":\"New lesson\",\"durationSeconds\":42}"))
        .andExpect(status().isUnprocessableContent());
  }

  @Test
  void removingFromUnknownPlaylistIsUnprocessable() throws Exception {
    mockMvc
        .perform(delete("/api/stub/playlists/unknown/videos/v1"))
        .andExpect(status().isUnprocessableContent());
  }

  @Test
  void isScopedToTheStubProfile() {
    Profile profile = StubCatalogController.class.getAnnotation(Profile.class);

    assertThat(profile).isNotNull();
    assertThat(profile.value()).containsExactly("stub");
  }
}
