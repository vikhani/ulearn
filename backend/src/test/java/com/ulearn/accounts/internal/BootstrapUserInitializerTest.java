package com.ulearn.accounts.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.ulearn.BaseIntegrationTest;
import com.ulearn.accounts.persistence.CredentialEntity;
import com.ulearn.accounts.persistence.CredentialRepository;
import com.ulearn.accounts.persistence.UserEntity;
import com.ulearn.accounts.persistence.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class BootstrapUserInitializerTest extends BaseIntegrationTest {

  @Autowired BootstrapUserInitializer initializer;

  @Autowired UserRepository userRepository;

  @Autowired CredentialRepository credentialRepository;

  @Autowired PasswordEncoder passwordEncoder;

  @Test
  void seedsExactlyOneBootstrapUserAndIsIdempotent() {
    assertThat(userRepository.findByUsername("test-user")).isPresent();

    long usersAfterStartup = userRepository.count();
    initializer.run(null);
    initializer.run(null);

    assertThat(userRepository.count()).isEqualTo(usersAfterStartup);
    assertThat(userRepository.findByUsername("test-user")).isPresent();
    assertThat(credentialRepository.findAll()).hasSize(1);
  }

  @Test
  void storesBcryptHashAndLeavesExistingCredentialUntouched() {
    UserEntity user = userRepository.findByUsername("test-user").orElseThrow();
    CredentialEntity seeded = credentialRepository.findById(user.getId()).orElseThrow();
    assertThat(seeded.getPasswordHash()).isNotEqualTo("test-password");
    assertThat(passwordEncoder.matches("test-password", seeded.getPasswordHash())).isTrue();

    initializer.run(null);

    CredentialEntity afterRestart = credentialRepository.findById(user.getId()).orElseThrow();
    assertThat(afterRestart.getPasswordHash()).isEqualTo(seeded.getPasswordHash());
  }

  @Test
  void changedPasswordSurvivesSimulatedRestart() {
    UserEntity user = userRepository.findByUsername("test-user").orElseThrow();
    CredentialEntity credential = credentialRepository.findById(user.getId()).orElseThrow();
    credential.setPasswordHash(passwordEncoder.encode("changed-password-1"));
    credentialRepository.saveAndFlush(credential);

    initializer.run(null);

    CredentialEntity afterRestart = credentialRepository.findById(user.getId()).orElseThrow();
    assertThat(passwordEncoder.matches("changed-password-1", afterRestart.getPasswordHash()))
        .isTrue();
    assertThat(passwordEncoder.matches("test-password", afterRestart.getPasswordHash())).isFalse();
  }
}
