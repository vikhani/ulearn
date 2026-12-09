package com.ulearn.accounts.web;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.ulearn.accounts.api.AccountProfile;
import com.ulearn.accounts.api.AccountView;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Exposes the authenticated identity and account settings. Ownership is derived from the
 * authenticated principal, never from client input (ADR-0008).
 */
@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
class AccountController {

  private final AccountProfile accountProfile;

  @GetMapping
  AccountView currentAccount() {
    return accountProfile.getProfile();
  }

  @PatchMapping
  AccountView updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
    return accountProfile.updateDisplayName(request.displayName());
  }

  @PutMapping("/password")
  void changePassword(@Valid @RequestBody ChangePasswordRequest request) {
    accountProfile.changePassword(request.currentPassword(), request.newPassword());
  }

  public record UpdateProfileRequest(
      @JsonProperty(value = "displayName", required = true)
          @Size(
              max = AccountProfile.DISPLAY_NAME_MAX_LENGTH,
              message = "displayName must be at most 100 characters")
          String displayName) {}

  public record ChangePasswordRequest(
      @NotBlank(message = "currentPassword is required") String currentPassword,
      @NotBlank(message = "newPassword is required") String newPassword) {}
}
