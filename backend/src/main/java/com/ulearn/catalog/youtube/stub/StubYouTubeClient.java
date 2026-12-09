package com.ulearn.catalog.youtube.stub;

import com.ulearn.catalog.api.CatalogUnavailableException;
import com.ulearn.catalog.api.PlaylistUnavailableException;
import com.ulearn.catalog.youtube.ResolvedPlaylist;
import com.ulearn.catalog.youtube.ResolvedVideo;
import com.ulearn.catalog.youtube.YouTubeClient;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Fixture-backed {@link YouTubeClient} for the {@code stub} profile. It keeps automated runs
 * deterministic and quota-free, and mirrors every outcome the real client can produce: a resolvable
 * playlist, an empty playlist, an unavailable playlist (404), and a temporarily unavailable API
 * (503). Fixture playlist URLs are documented in {@code docs/api/catalog.md}.
 *
 * <p>Fixture state is mutable so the stub test endpoint can add or remove a video and let automated
 * runs exercise re-sync deterministically. Playlists are stored copy-on-write in a {@link
 * ConcurrentHashMap}, so a resolve always sees a consistent list.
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

  private final Map<String, Fixture> fixtures = new ConcurrentHashMap<>();

  public StubYouTubeClient() {
    fixtures.put(
        STUDY_PLAYLIST_ID,
        fixture(
            "Stub Study Playlist",
            video("stubVideo001", "Welcome to the course", 0, 95),
            video("stubVideo002", "Setting up your environment", 1, 140),
            video("stubVideo003", "Your first lesson", 2, 65)));
    fixtures.put(
        PRACTICE_PLAYLIST_ID,
        fixture(
            "Stub Practice Playlist",
            video("stubPractice01", "Introduction", 0, 100),
            video("stubPractice02", "Practice", 1, 120),
            video("stubPractice03", "Wrap up", 2, 80)));
    fixtures.put(
        DEEP_PLAYLIST_ID,
        fixture(
            "Stub Deep-dive Playlist",
            video("stubDeep001", "Core concepts", 0, 180),
            video("stubDeep002", "Working with data", 1, 210),
            video("stubDeep003", "Advanced patterns", 2, 240),
            video("stubDeep004", "Testing the system", 3, 150),
            video("stubDeep005", "Deploying to production", 4, 190)));
    fixtures.put(EMPTY_PLAYLIST_ID, fixture("Stub Empty Playlist"));
  }

  @Override
  public ResolvedPlaylist resolvePlaylist(String playlistId) {
    if (BUSY_PLAYLIST_ID.equals(playlistId)) {
      throw new CatalogUnavailableException("YouTube Data API is temporarily unavailable");
    }
    Fixture fixture = fixtures.get(playlistId);
    if (fixture == null) {
      throw new PlaylistUnavailableException("Playlist " + playlistId + " is not available");
    }
    return new ResolvedPlaylist(playlistId, fixture.title(), List.copyOf(fixture.videos()));
  }

  /** Appends a video to a fixture playlist, at the next position. Test-only. */
  public void addVideo(String playlistId, String videoId, String title, int durationSeconds) {
    fixtures.compute(
        playlistId,
        (id, current) -> {
          if (current == null) {
            throw new PlaylistUnavailableException("Playlist " + playlistId + " is not available");
          }
          List<ResolvedVideo> updated = new ArrayList<>(current.videos());
          updated.add(new ResolvedVideo(videoId, title, updated.size(), durationSeconds));
          return new Fixture(current.title(), List.copyOf(updated));
        });
  }

  /**
   * Removes a video from a fixture playlist, closing the position gap. Returns whether the video
   * was present. Test-only.
   */
  public boolean removeVideo(String playlistId, String videoId) {
    AtomicBoolean removed = new AtomicBoolean(false);
    fixtures.compute(
        playlistId,
        (id, current) -> {
          if (current == null) {
            throw new PlaylistUnavailableException("Playlist " + playlistId + " is not available");
          }
          List<ResolvedVideo> remaining = new ArrayList<>();
          for (ResolvedVideo video : current.videos()) {
            if (video.videoId().equals(videoId)) {
              removed.set(true);
            } else {
              remaining.add(
                  new ResolvedVideo(
                      video.videoId(), video.title(), remaining.size(), video.durationSeconds()));
            }
          }
          return new Fixture(current.title(), List.copyOf(remaining));
        });
    return removed.get();
  }

  private static Fixture fixture(String title, ResolvedVideo... videos) {
    return new Fixture(title, List.of(videos));
  }

  private static ResolvedVideo video(
      String videoId, String title, int position, int durationSeconds) {
    return new ResolvedVideo(videoId, title, position, durationSeconds);
  }

  private record Fixture(String title, List<ResolvedVideo> videos) {}
}
