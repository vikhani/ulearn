package com.ulearn.sharing.api;

import java.util.List;

/** The read-only contents of a shared Course: no ids, no owner, no progress, no import target. */
public record PublicCourseView(String name, String playlistTitle, List<PublicLessonView> lessons) {}
