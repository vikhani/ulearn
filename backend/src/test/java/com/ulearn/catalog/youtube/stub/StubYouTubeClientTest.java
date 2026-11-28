package com.ulearn.catalog.youtube.stub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ulearn.catalog.api.CatalogUnavailableException;
import com.ulearn.catalog.api.PlaylistUnavailableException;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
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
}
