package com.ulearn.plans.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A Course's active Goal: a desired outcome expressed as a target date or a target completion
 * percentage. Exactly one of {@code targetDate} / {@code targetPercent} is set, matching {@code
 * targetType}.
 */
public record GoalView(
    UUID id,
    UUID courseId,
    GoalTargetType targetType,
    LocalDate targetDate,
    Integer targetPercent,
    Instant createdAt,
    Instant updatedAt) {}
