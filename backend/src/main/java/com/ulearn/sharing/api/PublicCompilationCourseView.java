package com.ulearn.sharing.api;

import java.util.List;

/** One ordered member of a public Compilation with its lessons; carries no progress. */
public record PublicCompilationCourseView(
    String name, int position, int lessonCount, List<PublicLessonView> lessons) {}
