package com.ulearn.catalog.youtube.stub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ulearn.catalog.api.CatalogUnavailableException;
import com.ulearn.catalog.api.PlaylistUnavailableException;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import org.junit.jupiter.api.Test;

class StubYouTubeClientTest {

  private final StubYouTubeClient client = new StubYouTubeClient();

  @Test
  void resolvesFixturePlaylistWithOrderedVideos() {
    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID);

    assertThat(playlist.playlistId()).isEqualTo(StubYouTubeClient.STUDY_PLAYLIST_ID);
    assertThat(playlist.title()).isEqualTo("Stub Study Playlist");
    assertThat(playlist.videos()).hasSize(3);
    assertThat(playlist.videos().get(0).position()).isZero();
    assertThat(playlist.videos().get(2).position()).isEqualTo(2);
    assertThat(playlist.videos().get(2).durationSeconds()).isEqualTo(65);
  }

  @Test
  void resolvesPracticeFixturePlaylistWithOrderedVideos() {
    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.PRACTICE_PLAYLIST_ID);

    assertThat(playlist.playlistId()).isEqualTo(StubYouTubeClient.PRACTICE_PLAYLIST_ID);
    assertThat(playlist.title()).isEqualTo("Stub Practice Playlist");
    assertThat(playlist.videos()).hasSize(3);
    assertThat(playlist.videos().get(0).title()).isEqualTo("Introduction");
    assertThat(playlist.videos().get(2).position()).isEqualTo(2);
  }

  @Test
  void resolvesDeepFixturePlaylistWithOrderedVideos() {
    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.DEEP_PLAYLIST_ID);

    assertThat(playlist.playlistId()).isEqualTo(StubYouTubeClient.DEEP_PLAYLIST_ID);
    assertThat(playlist.title()).isEqualTo("Stub Deep-dive Playlist");
    assertThat(playlist.videos()).hasSize(5);
    assertThat(playlist.videos().get(0).title()).isEqualTo("Core concepts");
    assertThat(playlist.videos().get(4).position()).isEqualTo(4);
  }

  @Test
  void resolvesEmptyFixturePlaylist() {
    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.EMPTY_PLAYLIST_ID);

    assertThat(playlist.title()).isEqualTo("Stub Empty Playlist");
    assertThat(playlist.videos()).isEmpty();
  }

  @Test
  void rejectsUnknownPlaylistAsUnavailable() {
    assertThatThrownBy(() -> client.resolvePlaylist(StubYouTubeClient.MISSING_PLAYLIST_ID))
        .isInstanceOf(PlaylistUnavailableException.class);
  }

  @Test
  void reportsBusyPlaylistAsCatalogUnavailable() {
    assertThatThrownBy(() -> client.resolvePlaylist(StubYouTubeClient.BUSY_PLAYLIST_ID))
        .isInstanceOf(CatalogUnavailableException.class);
  }

  @Test
  void addsVideoToFixturePlaylistAtNextPosition() {
    client.addVideo(StubYouTubeClient.STUDY_PLAYLIST_ID, "stubVideo004", "New lesson", 42);

    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID);

    assertThat(playlist.videos()).hasSize(4);
    assertThat(playlist.videos().get(3).videoId()).isEqualTo("stubVideo004");
    assertThat(playlist.videos().get(3).title()).isEqualTo("New lesson");
    assertThat(playlist.videos().get(3).position()).isEqualTo(3);
    assertThat(playlist.videos().get(3).durationSeconds()).isEqualTo(42);
  }

  @Test
  void removesVideoFromFixturePlaylistAndClosesPositionGap() {
    boolean removed = client.removeVideo(StubYouTubeClient.STUDY_PLAYLIST_ID, "stubVideo002");

    ResolvedPlaylist playlist = client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID);

    assertThat(removed).isTrue();
    assertThat(playlist.videos()).hasSize(2);
    assertThat(playlist.videos())
        .extracting(ResolvedVideo::videoId)
        .containsExactly("stubVideo001", "stubVideo003");
    assertThat(playlist.videos()).extracting(ResolvedVideo::position).containsExactly(0, 1);
  }

  @Test
  void removingUnknownVideoChangesNothing() {
    boolean removed = client.removeVideo(StubYouTubeClient.STUDY_PLAYLIST_ID, "nope");

    assertThat(removed).isFalse();
    assertThat(client.resolvePlaylist(StubYouTubeClient.STUDY_PLAYLIST_ID).videos()).hasSize(3);
  }

  @Test
  void mutatingUnknownPlaylistIsRejectedAsUnavailable() {
    assertThatThrownBy(() -> client.addVideo("unknown", "v", "t", 1))
        .isInstanceOf(PlaylistUnavailableException.class);
    assertThatThrownBy(() -> client.removeVideo("unknown", "v"))
        .isInstanceOf(PlaylistUnavailableException.class);
  }
}
