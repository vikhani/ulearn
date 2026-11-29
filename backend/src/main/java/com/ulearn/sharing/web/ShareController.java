package com.ulearn.sharing.web;

import com.ulearn.sharing.api.ShareView;
import com.ulearn.sharing.api.SharingService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Share management for the authenticated owner. Resource-scoped paths let the sharing capability
 * validate ownership; requests carry no user id (ADR-0008). Creating a link returns its URL once,
 * and may carry an optional owner-chosen slug in the body.
 */
@RestController
@RequiredArgsConstructor
public class ShareController {

  private final SharingService sharingService;

  @PostMapping("/api/courses/{courseId}/shares")
  @ResponseStatus(HttpStatus.CREATED)
  ShareView createCourseShare(
      @PathVariable UUID courseId, @RequestBody(required = false) CreateShareRequest request) {
    return sharingService.createCourseShare(courseId, link(request));
  }

  @GetMapping("/api/courses/{courseId}/shares")
  List<ShareView> listCourseShares(@PathVariable UUID courseId) {
    return sharingService.listCourseShares(courseId);
  }

  @PostMapping("/api/compilations/{compilationId}/shares")
  @ResponseStatus(HttpStatus.CREATED)
  ShareView createCompilationShare(
      @PathVariable UUID compilationId, @RequestBody(required = false) CreateShareRequest request) {
    return sharingService.createCompilationShare(compilationId, link(request));
  }

  @GetMapping("/api/compilations/{compilationId}/shares")
  List<ShareView> listCompilationShares(@PathVariable UUID compilationId) {
    return sharingService.listCompilationShares(compilationId);
  }

  @DeleteMapping("/api/shares/{shareId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void revokeShare(@PathVariable UUID shareId) {
    sharingService.revokeShare(shareId);
  }

  private static String link(CreateShareRequest request) {
    return request == null ? null : request.link();
  }

  /** Optional owner-chosen alias for the created link; absent generates a random token. */
  public record CreateShareRequest(String link) {}
}
