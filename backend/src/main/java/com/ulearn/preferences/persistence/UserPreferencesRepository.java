package com.ulearn.preferences.persistence;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserPreferencesRepository extends JpaRepository<UserPreferencesEntity, UUID> {

  /**
   * Inserts or replaces the owner's preferences in one statement, so two concurrent first saves
   * converge on a single row instead of one failing on the primary key. {@code updated_at} is set
   * here because the native statement bypasses the entity's own timestamping.
   */
  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(
      value =
          """
          INSERT INTO user_preferences (user_id, theme, default_course_visibility, updated_at)
          VALUES (:userId, :theme, :defaultCourseVisibility, now())
          ON CONFLICT (user_id) DO UPDATE
            SET theme = EXCLUDED.theme,
                default_course_visibility = EXCLUDED.default_course_visibility,
                updated_at = now()
          """,
      nativeQuery = true)
  void upsert(
      @Param("userId") UUID userId,
      @Param("theme") String theme,
      @Param("defaultCourseVisibility") String defaultCourseVisibility);
}
