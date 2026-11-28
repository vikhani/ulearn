package com.ulearn.compilations.web;

import com.ulearn.compilations.api.CompilationView;
import com.ulearn.compilations.api.CompilationVisibility;
import com.ulearn.compilations.api.CompilationsService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Compilations for the authenticated owner. Compilation-scoped paths let the compilations
 * capability validate the Compilation against the owner; requests carry no user id (ADR-0008).
 * Membership mutations return the updated Compilation so the client stays in sync.
 */
@RestController
@RequiredArgsConstructor
public class CompilationController {

  private final CompilationsService compilationsService;

  @GetMapping("/api/compilations")
  List<CompilationView> listCompilations() {
    return compilationsService.listCompilations();
  }

  @PostMapping("/api/compilations")
  @ResponseStatus(HttpStatus.CREATED)
  CompilationView createCompilation(@Valid @RequestBody CreateCompilationRequest request) {
    return compilationsService.createCompilation(request.title());
  }

  @GetMapping("/api/compilations/{compilationId}")
  CompilationView getCompilation(@PathVariable UUID compilationId) {
    return compilationsService.getCompilation(compilationId);
  }

  @PatchMapping("/api/compilations/{compilationId}")
  CompilationView updateCompilation(
      @PathVariable UUID compilationId, @Valid @RequestBody UpdateCompilationRequest request) {
    return compilationsService.updateCompilation(
        compilationId, request.title(), request.visibility());
  }

  @DeleteMapping("/api/compilations/{compilationId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteCompilation(@PathVariable UUID compilationId) {
    compilationsService.deleteCompilation(compilationId);
  }

  @PostMapping("/api/compilations/{compilationId}/courses")
  CompilationView addCourse(
      @PathVariable UUID compilationId, @Valid @RequestBody AddCourseRequest request) {
    return compilationsService.addCourse(compilationId, request.courseId());
  }

  @DeleteMapping("/api/compilations/{compilationId}/courses/{courseId}")
  CompilationView removeCourse(@PathVariable UUID compilationId, @PathVariable UUID courseId) {
    return compilationsService.removeCourse(compilationId, courseId);
  }

  @PutMapping("/api/compilations/{compilationId}/courses/order")
  CompilationView reorderCourses(
      @PathVariable UUID compilationId, @Valid @RequestBody ReorderCoursesRequest request) {
    return compilationsService.reorderCourses(compilationId, request.courseIds());
  }

  public record CreateCompilationRequest(String title) {}

  public record UpdateCompilationRequest(String title, CompilationVisibility visibility) {}

  public record AddCourseRequest(@NotNull(message = "courseId is required") UUID courseId) {}

  public record ReorderCoursesRequest(List<UUID> courseIds) {}
}
