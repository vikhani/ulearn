package com.ulearn.catalog.youtube.stub;

import com.ulearn.catalog.api.CatalogUnavailableException;
import com.ulearn.catalog.api.PlaylistUnavailableException;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.catalog.youtube.YouTubeClient;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Fixture-backed {@link YouTubeClient} for the {@code stub} profile. It keeps automated runs
 * deterministic and quota-free, and mirrors every outcome the real client can produce: a resolvable
 * playlist, an empty playlist, an unavailable playlist (404), and a temporarily unavailable API
 * (503). Fixture playlist URLs are documented in {@code docs/api/catalog.md}.
 */
@Component
@Profile("stub")
public class StubYouTubeClient implements YouTubeClient {

  public static final String STUDY_PLAYLIST_ID = "PLstubStudy01";
  public static final String PRACTICE_PLAYLIST_ID = "PLstubStudy02";
  public static final String DEEP_PLAYLIST_ID = "PLstubDeep01";
  public static final String EMPTY_PLAYLIST_ID = "PLstubEmpty01";
  public static final String MISSING_PLAYLIST_ID = "PLstubMissing1";
  public static final String BUSY_PLAYLIST_ID = "PLstubBusy01";

  public static final String STUDY_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + STUDY_PLAYLIST_ID;
  public static final String PRACTICE_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + PRACTICE_PLAYLIST_ID;
  public static final String DEEP_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + DEEP_PLAYLIST_ID;
  public static final String EMPTY_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + EMPTY_PLAYLIST_ID;
  public static final String MISSING_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + MISSING_PLAYLIST_ID;
  public static final String BUSY_PLAYLIST_URL =
      "https://www.youtube.com/playlist?list=" + BUSY_PLAYLIST_ID;

  private static final Map<String, ResolvedPlaylist> PLAYLISTS =
      Map.of(
          STUDY_PLAYLIST_ID,
          playlist(
              STUDY_PLAYLIST_ID,
              "Stub Study Playlist",
              video("stubVideo001", "Welcome to the course", 0, 95),
              video("stubVideo002", "Setting up your environment", 1, 140),
              video("stubVideo003", "Your first lesson", 2, 65)),
          PRACTICE_PLAYLIST_ID,
          playlist(
              PRACTICE_PLAYLIST_ID,
              "Stub Practice Playlist",
              video("stubPractice01", "Introduction", 0, 100),
              video("stubPractice02", "Practice", 1, 120),
              video("stubPractice03", "Wrap up", 2, 80)),
          DEEP_PLAYLIST_ID,
          playlist(
              DEEP_PLAYLIST_ID,
              "Stub Deep-dive Playlist",
              video("stubDeep001", "Core concepts", 0, 180),
              video("stubDeep002", "Working with data", 1, 210),
              video("stubDeep003", "Advanced patterns", 2, 240),
              video("stubDeep004", "Testing the system", 3, 150),
              video("stubDeep005", "Deploying to production", 4, 190)),
          EMPTY_PLAYLIST_ID,
          playlist(EMPTY_PLAYLIST_ID, "Stub Empty Playlist"));

  @Override
  public ResolvedPlaylist resolvePlaylist(String playlistId) {
    if (BUSY_PLAYLIST_ID.equals(playlistId)) {
      throw new CatalogUnavailableException("YouTube Data API is temporarily unavailable");
    }
    ResolvedPlaylist playlist = PLAYLISTS.get(playlistId);
    if (playlist == null) {
      throw new PlaylistUnavailableException("Playlist " + playlistId + " is not available");
    }
    return playlist;
  }

  private static ResolvedPlaylist playlist(
      String playlistId, String title, ResolvedVideo... videos) {
    return new ResolvedPlaylist(playlistId, title, List.of(videos));
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }
}
