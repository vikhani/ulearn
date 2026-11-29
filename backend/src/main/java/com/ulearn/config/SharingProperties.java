package com.ulearn.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configuration for share links. */
@ConfigurationProperties(prefix = "ulearn.sharing")
public class SharingProperties {

  /** Base URL for absolute share links; blank returns a relative {@code /s/<link>} path. */
  private String urlBase = "";

  public String getUrlBase() {
    return urlBase;
  }

  public void setUrlBase(String urlBase) {
    this.urlBase = urlBase;
  }
}
