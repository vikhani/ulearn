package com.ulearn.compilations.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CompilationRepository extends JpaRepository<CompilationEntity, UUID> {

  List<CompilationEntity> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);

  Optional<CompilationEntity> findByIdAndOwnerId(UUID id, UUID ownerId);
}
