package com.ulearn.progress.api;

import java.util.UUID;

/**
 * A user's progress on one Lesson: its completion state, whether a manual mark currently overrides
 * automatic tracking, the maximum watched time seen, and the position at which to resume playback
 * (zero when the Lesson restarts from the beginning).
 */
public record LessonProgressView(
    UUID lessonId,
    ProgressState state,
    boolean completed,
    boolean manualOverride,
    int maxWatchedSeconds,
    int resumePositionSeconds) {}
