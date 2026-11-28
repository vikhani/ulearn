package com.ulearn.sharing.api;

/**
 * A lesson as exposed by a public share: its metadata only. This type physically cannot carry any
 * user's progress, which is why public views never reuse the owner-facing progress DTOs.
 */
public record PublicLessonView(
    int position, String title, int durationSeconds, boolean available, String youtubeUrl) {}
