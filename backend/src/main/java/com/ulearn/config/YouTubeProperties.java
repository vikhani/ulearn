package com.ulearn.config;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "ulearn.youtube")
public class YouTubeProperties {

  @NotBlank(message = "YOUTUBE_API_KEY must be set")
  private String apiKey;
}
