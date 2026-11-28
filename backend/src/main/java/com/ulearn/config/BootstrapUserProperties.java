package com.ulearn.config;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "ulearn.bootstrap")
public class BootstrapUserProperties {

  @NotBlank(message = "BOOTSTRAP_USERNAME must be set")
  private String username;

  @NotBlank(message = "BOOTSTRAP_PASSWORD must be set")
  private String password;
}
