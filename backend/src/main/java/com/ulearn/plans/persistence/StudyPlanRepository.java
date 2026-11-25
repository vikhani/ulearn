package com.ulearn.plans.persistence;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudyPlanRepository extends JpaRepository<StudyPlanEntity, UUID> {

  Optional<StudyPlanEntity> findByCourseId(UUID courseId);

  List<StudyPlanEntity> findByCourseIdIn(Collection<UUID> courseIds);
}
