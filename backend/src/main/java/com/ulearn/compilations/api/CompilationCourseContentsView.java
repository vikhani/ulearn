package com.ulearn.compilations.api;

import com.ulearn.catalog.api.LessonView;
import java.util.List;
import java.util.UUID;

/** One member Course inside {@link CompilationContentsView}, with its position and lessons. */
public record CompilationCourseContentsView(
    UUID courseId, String name, int position, int lessonCount, List<LessonView> lessons) {}
