package com.ulearn.sharing.web;

import com.ulearn.sharing.api.PublicShareView;
import com.ulearn.sharing.api.SharingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * The only unauthenticated resource endpoint besides health: a share slug or token resolves to
 * read-only contents with no progress and no owner data.
 */
@RestController
@RequiredArgsConstructor
public class PublicShareController {

  private final SharingService sharingService;

  @GetMapping("/api/public/shares/{link}")
  PublicShareView getSharedResource(@PathVariable String link) {
    return sharingService.getPublicShare(link);
  }
}
