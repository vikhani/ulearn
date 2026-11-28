package com.ulearn.compilations.persistence;

import com.ulearn.compilations.api.CompilationVisibility;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * A user-owned Compilation: an ordered bundle of the owner's Courses. Members are stored separately
 * in {@link CompilationCourseEntity}; deleting a Compilation never touches the member Courses.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "compilations")
public class CompilationEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  private UUID id;

  @Column(name = "owner_id", nullable = false)
  private UUID ownerId;

  @Column(nullable = false)
  private String title;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private CompilationVisibility visibility;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  public CompilationEntity(UUID ownerId, String title) {
    this.ownerId = ownerId;
    this.title = title;
    this.visibility = CompilationVisibility.PRIVATE;
    this.createdAt = Instant.now();
  }

  public void rename(String title) {
    this.title = title;
  }

  public void setVisibility(CompilationVisibility visibility) {
    this.visibility = visibility;
  }
}
