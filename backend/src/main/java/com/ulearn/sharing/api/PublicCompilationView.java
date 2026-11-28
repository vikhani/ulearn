package com.ulearn.sharing.api;

import java.util.List;

/** The read-only contents of a shared Compilation: its title and ordered member Courses. */
public record PublicCompilationView(String title, List<PublicCompilationCourseView> courses) {}
