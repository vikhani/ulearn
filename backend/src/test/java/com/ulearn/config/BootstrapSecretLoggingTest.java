package com.ulearn.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.ulearn.BaseIntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/**
 * Guards that the bootstrap password never reaches the startup logs. It deliberately overrides
 * {@code ulearn.bootstrap.password} with a distinctive value so the assertion can search for it,
 * and that override gives this class its own cached context: the startup output must be produced
 * while this test runs for {@link OutputCaptureExtension} to observe it.
 */
@SpringBootTest(properties = "ulearn.bootstrap.password=unique-bootstrap-secret")
@ExtendWith(OutputCaptureExtension.class)
class BootstrapSecretLoggingTest extends BaseIntegrationTest {

  @Test
  void bootstrapPasswordNeverAppearsInStartupLogs(CapturedOutput output) {
    assertThat(output).contains(":: Spring Boot ::");
    assertThat(output).doesNotContain("unique-bootstrap-secret");
  }
}
