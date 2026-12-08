package com.ulearn.sharing.persistence;

import com.ulearn.sharing.api.ShareResourceType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ShareRepository extends JpaRepository<ShareEntity, UUID> {

  Optional<ShareEntity> findByTokenHashAndRevokedAtIsNull(String tokenHash);

  Optional<ShareEntity> findBySlugIgnoreCaseAndRevokedAtIsNull(String slug);

  boolean existsBySlugIgnoreCaseAndRevokedAtIsNull(String slug);

  Optional<ShareEntity> findByIdAndOwnerId(UUID id, UUID ownerId);

  List<ShareEntity> findByResourceTypeAndResourceIdAndRevokedAtIsNullOrderByCreatedAtDesc(
      ShareResourceType resourceType, UUID resourceId);

  List<ShareEntity> findByResourceTypeAndResourceIdAndRevokedAtIsNull(
      ShareResourceType resourceType, UUID resourceId);
}
