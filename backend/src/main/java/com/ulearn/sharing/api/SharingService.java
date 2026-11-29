package com.ulearn.sharing.api;

import java.util.List;
import java.util.UUID;

/**
 * Share links for the authenticated owner plus the anonymous resolution path. Creating a link
 * requires ownership and makes the resource shareable; the plaintext token is returned once and
 * stored only as a hash. An optional owner-chosen slug is stored in plaintext and resolves
 * directly. The owner can revoke any link, and making a resource private revokes all of its links.
 */
public interface SharingService {

  /** Creates a course share link, optionally with an owner-chosen slug, and returns its URL. */
  ShareView createCourseShare(UUID courseId, String slug);

  /** Creates a compilation share link, optionally with an owner-chosen slug. */
  ShareView createCompilationShare(UUID compilationId, String slug);

  /** Lists the active share links for an owned Course, newest first. */
  List<ShareView> listCourseShares(UUID courseId);

  /** Lists the active share links for an owned Compilation, newest first. */
  List<ShareView> listCompilationShares(UUID compilationId);

  /** Revokes an owned share link; revoked links stop resolving. */
  void revokeShare(UUID shareId);

  /** Resolves a share slug or token anonymously to read-only contents. */
  PublicShareView getPublicShare(String link);
}
