package com.ulearn.sharing.persistence;

import com.ulearn.sharing.api.ShareResourceType;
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

/**
 * A share link. Only the SHA-256 hash of the token is persisted, so a leaked row cannot be used to
 * open the link. Revoking stamps {@code revoked_at}; a revoked link never resolves again.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "shares")
public class ShareEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  private UUID id;

  @Column(name = "token_hash", nullable = false, unique = true)
  private String tokenHash;

  @Enumerated(EnumType.STRING)
  @Column(name = "resource_type", nullable = false)
  private ShareResourceType resourceType;

  @Column(name = "resource_id", nullable = false)
  private UUID resourceId;

  @Column(name = "owner_id", nullable = false)
  private UUID ownerId;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  @Column(name = "revoked_at")
  private Instant revokedAt;

  public ShareEntity(
      String tokenHash,
      ShareResourceType resourceType,
      UUID resourceId,
      UUID ownerId,
      Instant createdAt) {
    this.tokenHash = tokenHash;
    this.resourceType = resourceType;
    this.resourceId = resourceId;
    this.ownerId = ownerId;
    this.createdAt = createdAt;
  }

  public void revoke(Instant at) {
    if (this.revokedAt == null) {
      this.revokedAt = at;
    }
  }

  public boolean isActive() {
    return revokedAt == null;
  }
}
