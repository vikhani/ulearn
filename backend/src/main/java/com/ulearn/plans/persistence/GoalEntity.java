package com.ulearn.plans.persistence;

import com.ulearn.plans.api.GoalTargetType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * A Course's active Goal. One row per Course (unique {@code course_id}); setting a new Goal
 * replaces the existing row. The Course is referenced by id (not a JPA relation) to keep the plans
 * capability decoupled from the catalog capability.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "goals")
public class GoalEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  private UUID id;

  @Column(name = "course_id", nullable = false)
  private UUID courseId;

  @Enumerated(EnumType.STRING)
  @Column(name = "target_type", nullable = false)
  private GoalTargetType targetType;

  @Column(name = "target_date")
  private LocalDate targetDate;

  @Column(name = "target_percent")
  private Integer targetPercent;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  public GoalEntity(UUID courseId) {
    this.courseId = courseId;
    this.createdAt = Instant.now();
  }

  public void update(GoalTargetType targetType, LocalDate targetDate, Integer targetPercent) {
    this.targetType = targetType;
    this.targetDate = targetDate;
    this.targetPercent = targetPercent;
  }
}
