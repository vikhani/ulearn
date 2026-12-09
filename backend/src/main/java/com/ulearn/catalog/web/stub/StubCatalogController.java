package com.ulearn.catalog.web.stub;

import com.ulearn.catalog.youtube.stub.StubYouTubeClient;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Test-only endpoints for the {@code stub} profile: mutate a fixture playlist so automated runs can
 * exercise re-sync deterministically. The controller is registered only under the {@code stub}
 * profile and never exists in a real deployment.
 */
@RestController
@RequestMapping("/api/stub/playlists")
@Profile("stub")
@RequiredArgsConstructor
public class StubCatalogController {

  private final StubYouTubeClient stubYouTubeClient;

  @PostMapping("/{playlistId}/videos")
  @ResponseStatus(HttpStatus.CREATED)
  void addVideo(@PathVariable String playlistId, @Valid @RequestBody AddStubVideoRequest request) {
    stubYouTubeClient.addVideo(
        playlistId, request.videoId(), request.title(), request.durationSeconds());
  }

  @DeleteMapping("/{playlistId}/videos/{videoId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void removeVideo(@PathVariable String playlistId, @PathVariable String videoId) {
    if (!stubYouTubeClient.removeVideo(playlistId, videoId)) {
      throw new ResponseStatusException(
          HttpStatus.NOT_FOUND, "Video " + videoId + " is not in playlist " + playlistId);
    }
  }

  public record AddStubVideoRequest(
      @NotBlank(message = "videoId is required") String videoId,
      @NotBlank(message = "title is required") String title,
      @PositiveOrZero(message = "durationSeconds must not be negative") int durationSeconds) {}
}
