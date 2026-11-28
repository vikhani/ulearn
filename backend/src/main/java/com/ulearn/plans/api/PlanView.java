package com.ulearn.plans.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** A Course's Study Plan (target date + weekly commitment) with its derived schedule status. */
public record PlanView(
    UUID id,
    UUID courseId,
    LocalDate targetDate,
    int weeklyCommitment,
    LocalDate startDate,
    Instant createdAt,
    Instant updatedAt,
    PlanStatusView status) {}
