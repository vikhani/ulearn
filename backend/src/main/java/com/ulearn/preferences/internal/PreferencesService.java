package com.ulearn.preferences.internal;

import com.ulearn.accounts.api.CurrentUserProvider;
import com.ulearn.preferences.api.AppPreferences;
import com.ulearn.preferences.api.DefaultCourseVisibility;
import com.ulearn.preferences.api.PreferencesView;
import com.ulearn.preferences.api.Theme;
import com.ulearn.preferences.persistence.UserPreferencesEntity;
import com.ulearn.preferences.persistence.UserPreferencesRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Stores each owner's preferences keyed by the authenticated user id. No row means "never saved",
 * so reads fall back to the documented defaults, and the first update inserts one.
 */
@Service
@RequiredArgsConstructor
class PreferencesService implements AppPreferences {

  private final UserPreferencesRepository userPreferencesRepository;
  private final CurrentUserProvider currentUserProvider;

  @Override
  @Transactional(readOnly = true)
  public PreferencesView getPreferences() {
    return userPreferencesRepository
        .findById(currentUserProvider.currentUser().id())
        .map(PreferencesService::toView)
        .orElseGet(PreferencesView::defaults);
  }

  @Override
  @Transactional(readOnly = true)
  public DefaultCourseVisibility defaultCourseVisibility() {
    return userPreferencesRepository
        .findById(currentUserProvider.currentUser().id())
        .map(UserPreferencesEntity::getDefaultCourseVisibility)
        .orElseGet(PreferencesView.defaults()::defaultCourseVisibility);
  }

  @Override
  @Transactional
  public PreferencesView updatePreferences(
      Theme theme, DefaultCourseVisibility defaultCourseVisibility) {
    userPreferencesRepository.upsert(
        currentUserProvider.currentUser().id(), theme.name(), defaultCourseVisibility.name());
    return new PreferencesView(theme, defaultCourseVisibility);
  }

  private static PreferencesView toView(UserPreferencesEntity preferences) {
    return new PreferencesView(preferences.getTheme(), preferences.getDefaultCourseVisibility());
  }
}
