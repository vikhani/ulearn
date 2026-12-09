package com.ulearn.preferences.persistence;

import com.ulearn.preferences.api.DefaultCourseVisibility;
import com.ulearn.preferences.api.Theme;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A user's app-wide preferences, keyed by the owning user. A row exists only after the owner saves
 * preferences; until then the service reports the documented defaults.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "user_preferences")
public class UserPreferencesEntity {

  @Id
  @Column(name = "user_id", nullable = false)
  private UUID userId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private Theme theme;

  @Enumerated(EnumType.STRING)
  @Column(name = "default_course_visibility", nullable = false)
  private DefaultCourseVisibility defaultCourseVisibility;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  public UserPreferencesEntity(
      UUID userId, Theme theme, DefaultCourseVisibility defaultCourseVisibility) {
    this.userId = userId;
    this.theme = theme;
    this.defaultCourseVisibility = defaultCourseVisibility;
    this.updatedAt = Instant.now();
  }

  public void update(Theme theme, DefaultCourseVisibility defaultCourseVisibility) {
    this.theme = theme;
    this.defaultCourseVisibility = defaultCourseVisibility;
    this.updatedAt = Instant.now();
  }
}
