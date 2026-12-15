package com.ulearn.accounts.api;

/**
 * The account capability's contract for the signed-in user's profile. The owner is always the
 * authenticated principal (ADR-0008), never a client-supplied id.
 */
public interface AccountProfile {

  int DISPLAY_NAME_MAX_LENGTH = 100;
  int PASSWORD_MIN_LENGTH = 8;

  /** Returns the authenticated user's profile. */
  AccountView getProfile();

  /** Sets the user's display name (trimmed; blank clears it) and returns the profile. */
  AccountView updateDisplayName(String displayName);

  /**
   * Changes the authenticated user's password after checking the current one.
   *
   * @throws AccountValidationException when the current password is wrong, the new password is too
   *     short, or the new password equals the current one
   */
  void changePassword(String currentPassword, String newPassword);
}
