package com.ulearn.plans.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
 * A Course's Study Plan: a target date and a weekly commitment in Lessons per week, plus the start
 * date the schedule is measured from. One row per Course (unique {@code course_id}); creating a new
 * plan replaces the existing row.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "study_plans")
public class StudyPlanEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  private UUID id;

  @Column(name = "course_id", nullable = false)
  private UUID courseId;

  @Column(name = "target_date", nullable = false)
  private LocalDate targetDate;

  @Column(name = "weekly_commitment", nullable = false)
  private int weeklyCommitment;

  @Column(name = "start_date", nullable = false)
  private LocalDate startDate;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  public StudyPlanEntity(
      UUID courseId, LocalDate targetDate, int weeklyCommitment, LocalDate startDate) {
    this.courseId = courseId;
    this.targetDate = targetDate;
    this.weeklyCommitment = weeklyCommitment;
    this.startDate = startDate;
    this.createdAt = Instant.now();
  }

  /** Replaces the plan's schedule, restarting the measurement window at {@code startDate}. */
  public void replace(LocalDate targetDate, int weeklyCommitment, LocalDate startDate) {
    this.targetDate = targetDate;
    this.weeklyCommitment = weeklyCommitment;
    this.startDate = startDate;
  }

  /** Applies an update, leaving null fields unchanged and keeping the original start date. */
  public void update(LocalDate targetDate, Integer weeklyCommitment) {
    if (targetDate != null) {
      this.targetDate = targetDate;
    }
    if (weeklyCommitment != null) {
      this.weeklyCommitment = weeklyCommitment;
    }
  }
}
