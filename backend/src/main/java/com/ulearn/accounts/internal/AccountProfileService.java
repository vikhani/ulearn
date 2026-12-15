package com.ulearn.accounts.internal;

import com.ulearn.accounts.api.AccountNotFoundException;
import com.ulearn.accounts.api.AccountProfile;
import com.ulearn.accounts.api.AccountValidationException;
import com.ulearn.accounts.api.AccountView;
import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.accounts.persistence.CredentialEntity;
import com.ulearn.accounts.persistence.CredentialRepository;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reads and updates the authenticated user's profile and credential. Ownership comes from the
 * authenticated principal, so it never trusts a client-supplied id (ADR-0008).
 */
@Service
@RequiredArgsConstructor
class AccountProfileService implements AccountProfile {

  private final UserRepository userRepository;
  private final CredentialRepository credentialRepository;
  private final PasswordEncoder passwordEncoder;
  private final CurrentUserProvider currentUserProvider;

  @Override
  @Transactional(readOnly = true)
  public AccountView getProfile() {
    return toView(loadUser());
  }

  @Override
  @Transactional
  public AccountView updateDisplayName(String displayName) {
    UserEntity user = loadUser();
    user.setDisplayName(normalizeDisplayName(displayName));
    return toView(userRepository.save(user));
  }

  @Override
  public void changePassword(String currentPassword, String newPassword) {
    UUID userId = currentUserProvider.currentUser().id();
    CredentialEntity credential =
        credentialRepository.findById(userId).orElseThrow(AccountNotFoundException::new);

    if (!passwordEncoder.matches(currentPassword, credential.getPasswordHash())) {
      throw new AccountValidationException("Password change request is invalid");
    }
    if (newPassword.length() < PASSWORD_MIN_LENGTH) {
      throw new AccountValidationException(
          "New password must be at least " + PASSWORD_MIN_LENGTH + " characters");
    }
    if (passwordEncoder.matches(newPassword, credential.getPasswordHash())) {
      throw new AccountValidationException(
          "New password must be different from the current password");
    }

    credential.setPasswordHash(passwordEncoder.encode(newPassword));
    credentialRepository.save(credential);
  }

  private UserEntity loadUser() {
    return userRepository
        .findById(currentUserProvider.currentUser().id())
        .orElseThrow(AccountNotFoundException::new);
  }

  private static AccountView toView(UserEntity user) {
    return new AccountView(user.getId(), user.getUsername(), user.getDisplayName());
  }

  private static String normalizeDisplayName(String displayName) {
    if (displayName == null) {
      return null;
    }
    String trimmed = displayName.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }
}
