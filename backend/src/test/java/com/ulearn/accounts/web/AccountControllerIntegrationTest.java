package com.ulearn.accounts.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ulearn.BaseIntegrationTest;
import com.ulearn.accounts.persistence.CredentialRepository;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class AccountControllerIntegrationTest extends BaseIntegrationTest {

  @Autowired UserRepository userRepository;
  @Autowired CredentialRepository credentialRepository;
  @Autowired PasswordEncoder passwordEncoder;

  @Test
  void returnsTheProfileWithDisplayName() throws Exception {
    mockMvc
        .perform(get("/api/account").with(httpBasic("test-user", "test-password")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.username").value("test-user"))
        .andExpect(jsonPath("$.displayName").value("test-user"))
        .andExpect(jsonPath("$.id").isNotEmpty());
  }

  @Test
  void updatesAndClearsTheDisplayName() throws Exception {
    mockMvc
        .perform(
            patch("/api/account")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"  Alice  \"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.username").value("test-user"))
        .andExpect(jsonPath("$.displayName").value("Alice"));

    UserEntity user = userRepository.findByUsername("test-user").orElseThrow();
    assertThat(user.getDisplayName()).isEqualTo("Alice");

    mockMvc
        .perform(
            patch("/api/account")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"   \"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.displayName").isEmpty());

    UserEntity cleared = userRepository.findByUsername("test-user").orElseThrow();
    assertThat(cleared.getDisplayName()).isNull();
  }

  @Test
  void rejectsTooLongDisplayName() throws Exception {
    String longName = "a".repeat(101);
    mockMvc
        .perform(
            patch("/api/account")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"" + longName + "\"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void rejectsProfileUpdateWithoutDisplayName() throws Exception {
    mockMvc
        .perform(
            patch("/api/account")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void changesPasswordAndAuthenticatesWithTheNewOne() throws Exception {
    mockMvc
        .perform(
            put("/api/account/password")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"currentPassword\":\"test-password\",\"newPassword\":\"new-password-1\"}"))
        .andExpect(status().isOk());

    UserEntity user = userRepository.findByUsername("test-user").orElseThrow();
    String hash = credentialRepository.findById(user.getId()).orElseThrow().getPasswordHash();
    assertThat(passwordEncoder.matches("new-password-1", hash)).isTrue();

    mockMvc
        .perform(get("/api/account").with(httpBasic("test-user", "new-password-1")))
        .andExpect(status().isOk());
    mockMvc
        .perform(get("/api/account").with(httpBasic("test-user", "test-password")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void rejectsWrongCurrentPasswordWithoutChangingIt() throws Exception {
    mockMvc
        .perform(
            put("/api/account/password")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"wrong\",\"newPassword\":\"new-password-1\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.title").value("Validation failed"))
        .andExpect(jsonPath("$.detail").value("Password change request is invalid"));

    UserEntity user = userRepository.findByUsername("test-user").orElseThrow();
    String hash = credentialRepository.findById(user.getId()).orElseThrow().getPasswordHash();
    assertThat(passwordEncoder.matches("test-password", hash)).isTrue();
  }

  @Test
  void rejectsWeakNewPassword() throws Exception {
    mockMvc
        .perform(
            put("/api/account/password")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"test-password\",\"newPassword\":\"short\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.detail").value("New password must be at least 8 characters"));
  }

  @Test
  void rejectsNewPasswordSameAsCurrent() throws Exception {
    mockMvc
        .perform(
            put("/api/account/password")
                .with(httpBasic("test-user", "test-password"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"currentPassword\":\"test-password\",\"newPassword\":\"test-password\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(
            jsonPath("$.detail").value("New password must be different from the current password"));
  }
}
