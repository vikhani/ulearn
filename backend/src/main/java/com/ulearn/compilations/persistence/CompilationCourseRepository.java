package com.ulearn.compilations.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CompilationCourseRepository
    extends JpaRepository<CompilationCourseEntity, CompilationCourseId> {

  List<CompilationCourseEntity> findByCompilationIdOrderByPositionAsc(UUID compilationId);

  Optional<CompilationCourseEntity> findByCompilationIdAndCourseId(
      UUID compilationId, UUID courseId);

  void deleteByCompilationId(UUID compilationId);

  void deleteByCompilationIdAndCourseId(UUID compilationId, UUID courseId);
}
