package com.ulearn.plans.persistence;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GoalRepository extends JpaRepository<GoalEntity, UUID> {

  Optional<GoalEntity> findByCourseId(UUID courseId);

  void deleteByCourseId(UUID courseId);
}
