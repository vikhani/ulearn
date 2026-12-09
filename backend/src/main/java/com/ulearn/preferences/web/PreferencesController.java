package com.ulearn.preferences.web;

import com.ulearn.preferences.api.AppPreferences;
import com.ulearn.preferences.api.DefaultCourseVisibility;
import com.ulearn.preferences.api.PreferencesView;
import com.ulearn.preferences.api.Theme;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Preferences endpoints for the authenticated owner. Requests carry no user id: the owner comes
 * from the authenticated principal (ADR-0008).
 */
@RestController
@RequestMapping("/api/preferences")
@RequiredArgsConstructor
class PreferencesController {

  private final AppPreferences appPreferences;

  @GetMapping
  PreferencesView get() {
    return appPreferences.getPreferences();
  }

  @PutMapping
  PreferencesView update(@Valid @RequestBody UpdatePreferencesRequest request) {
    return appPreferences.updatePreferences(request.theme(), request.defaultCourseVisibility());
  }

  record UpdatePreferencesRequest(
      @NotNull(message = "theme is required") Theme theme,
      @NotNull(message = "defaultCourseVisibility is required")
          DefaultCourseVisibility defaultCourseVisibility) {}
}
